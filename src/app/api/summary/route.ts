import Anthropic from '@anthropic-ai/sdk';
import type { ReportModel } from '@/lib/report';

const enabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

export async function GET() {
  return Response.json({ enabled: enabled() });
}

export async function POST(req: Request) {
  if (!enabled()) return Response.json({ error: 'Chưa cấu hình ANTHROPIC_API_KEY' }, { status: 501 });
  const { model: m } = (await req.json()) as { model: ReportModel };
  const data = {
    ky: m.period.label, ky_truoc: m.prev.label, pham_vi: m.header.scope || 'toàn đơn vị',
    so_lieu: m.k, so_sanh: { ky_nay: m.cur, ky_truoc: m.pst },
    da_xong: m.done.slice(0, 60).map((t) => ({ viec: t.title, nhom: t.group, ket_qua: t.result })),
    dang_lam: m.doing.slice(0, 40).map((t) => ({ viec: t.title, tien_do: t.progress + '%', han: t.due, tre: t.late })),
    chi_tieu: m.goals, vuong_mac: m.issues.map((x) => x.title + ' ' + x.text), du_an: m.projects.map((p) => ({ ten: p.name, tien_do: p.progress + '%' })),
  };
  const prompt = `Bạn là chuyên viên viết báo cáo công việc trình lãnh đạo. Dựa trên dữ liệu JSON dưới đây, viết phần "Nhận định chung" cho báo cáo ${m.period.label}: 2 đến 3 đoạn văn ngắn (tổng 120–180 từ), văn phong hành chính, khách quan, súc tích; nêu kết quả nổi bật kèm số liệu cụ thể, so sánh với kỳ trước, đánh giá tiến độ và chỉ tiêu, nêu ngắn gọn vấn đề cần lưu ý nếu có. Không dùng markdown, tiêu đề hay gạch đầu dòng; không bịa số liệu ngoài dữ liệu. Mỗi đoạn trên một dòng.\n\n${JSON.stringify(data)}`;
  const client = new Anthropic();
  try {
    const r = await client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      output_config: { effort: 'low' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      messages: [{ role: 'user', content: prompt }],
    } as Anthropic.Beta.MessageCreateParamsNonStreaming);
    if (r.stop_reason === 'refusal') return Response.json({ error: 'Mô hình từ chối yêu cầu này' }, { status: 422 });
    const text = r.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text').map((b) => b.text).join('\n').trim();
    return Response.json({ text });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return Response.json({ error: 'Đang quá tải, thử lại sau ít phút' }, { status: 429 });
    if (e instanceof Anthropic.AuthenticationError) return Response.json({ error: 'Khóa API không hợp lệ' }, { status: 500 });
    if (e instanceof Anthropic.APIError) return Response.json({ error: `Lỗi API ${e.status}` }, { status: 502 });
    return Response.json({ error: 'Không kết nối được dịch vụ AI' }, { status: 502 });
  }
}
