import Anthropic from '@anthropic-ai/sdk';
import { CATEGORIES } from '@/lib/normalize';

const schema = {
  type: 'object', additionalProperties: false,
  required: ['name', 'category', 'description', 'outcomes', 'unit', 'code', 'start_date', 'end_date', 'priority', 'status', 'tags'],
  properties: {
    name: { type: 'string' }, category: { type: 'string', enum: CATEGORIES.map(([c]) => c) },
    description: { type: 'string' }, outcomes: { type: 'string' }, unit: { type: 'string' }, code: { type: 'string' },
    start_date: { type: ['string', 'null'] }, end_date: { type: ['string', 'null'] },
    priority: { type: 'string', enum: ['high', 'mid', 'low'] }, status: { type: 'string', enum: ['todo', 'doing', 'hold', 'done'] },
    tags: { type: 'string' },
  },
};

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ error: 'off' }, { status: 501 });
  const { text } = (await req.json()) as { text: string };
  if (!text || text.length > 6000) return Response.json({ error: 'Nội dung trống hoặc quá dài' }, { status: 400 });
  const prompt = `Hôm nay là ${new Date().toISOString().slice(0, 10)}. Người dùng mô tả một dự án/nhiệm vụ bằng lời tự nhiên (có thể viết tắt, văn nói). Hãy chuyển thành hồ sơ dự án theo văn phong hành chính Việt Nam (tinh thần Nghị định 30/2020/NĐ-CP): ngắn gọn, chính xác, khách quan, không dùng từ lóng, viết hoa đúng quy tắc.
- name: tên dự án/nhiệm vụ, bắt đầu bằng động từ phù hợp (Triển khai, Xây dựng, Hoàn thiện, Tổ chức, Rà soát, Số hóa...), tối đa 15 từ, không có dấu chấm cuối.
- category: lĩnh vực phù hợp nhất.
- description: mục tiêu và phạm vi, 1–3 câu hoàn chỉnh.
- outcomes: kết quả, chỉ tiêu cụ thể nếu có, mỗi ý một dòng, không gạch đầu dòng; để trống nếu không có.
- unit: đơn vị chủ trì, phối hợp nếu có; code: mã dự án nếu có.
- start_date, end_date: dạng YYYY-MM-DD nếu suy ra được, nếu không thì null.
- tags: 2–5 từ khóa ngắn, cách nhau dấu phẩy, gồm cả lĩnh vực.
Không bịa thông tin không có trong mô tả.

Mô tả của người dùng:
${text}`;
  const client = new Anthropic();
  try {
    const r = await client.beta.messages.create({
      model: 'claude-opus-5-5', max_tokens: 4000,
      output_config: { effort: 'low', format: { type: 'json_schema', schema } },
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      messages: [{ role: 'user', content: prompt }],
    } as Anthropic.Beta.MessageCreateParamsNonStreaming);
    if (r.stop_reason === 'refusal') return Response.json({ error: 'Mô hình từ chối yêu cầu này' }, { status: 422 });
    const out = r.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text').map((b) => b.text).join('');
    return Response.json({ draft: JSON.parse(out) });
  } catch (e) {
    if (e instanceof Anthropic.APIError) return Response.json({ error: `Lỗi API ${e.status}` }, { status: 502 });
    return Response.json({ error: 'Không xử lý được' }, { status: 502 });
  }
}
