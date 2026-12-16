// Chuẩn hóa nội dung dự án nhập tự do: phân loại lĩnh vực, tách ngày, viết lại theo văn phong hành chính.
import type { Priority, Status } from './types';

export interface ProjectDraft {
  name: string; category: string; description: string; outcomes: string; unit: string; code: string;
  start_date: string | null; end_date: string | null; priority: Priority; status: Status; tags: string;
}

// Ranh giới từ cho tiếng Việt (\b của JavaScript không nhận chữ có dấu)
const W = (words: string, flags = 'giu') => new RegExp(`(?<![\\p{L}\\d])(?:${words})(?![\\p{L}\\d])`, flags);

export const CATEGORIES: [string, RegExp][] = [
  ['Chuyển đổi số', W('số hóa|chuyển đổi số|phần mềm|ứng dụng|app|hệ thống|dữ liệu|data|crm|erp|cntt|công nghệ|chữ ký số|ký số|website|web|nền tảng|tự động hóa|ai', 'iu')],
  ['Tài chính – Kế toán', W('tài chính|kế toán|ngân sách|thuế|chi phí|quyết toán|thanh toán|dòng tiền|kiểm toán', 'iu')],
  ['Nhân sự – Đào tạo', W('nhân sự|tuyển dụng|đào tạo|bồi dưỡng|lương|thi đua|khen thưởng|văn hóa doanh nghiệp|năng lực', 'iu')],
  ['Kinh doanh – Thị trường', W('kinh doanh|bán hàng|khách hàng|doanh thu|thị trường|marketing|truyền thông|thương hiệu|sales|đối tác', 'iu')],
  ['Pháp chế – Tuân thủ', W('pháp chế|pháp lý|hợp đồng|quy chế|quy định|tuân thủ|thanh tra', 'iu')],
  ['Đầu tư – Xây dựng', W('đầu tư|xây dựng công trình|công trình|thi công|mua sắm|đấu thầu|cải tạo|sửa chữa|trang thiết bị', 'iu')],
  ['Vận hành – Quy trình', W('quy trình|vận hành|iso|cải tiến|năng suất|chất lượng|kho|logistics|sản xuất', 'iu')],
  ['Hành chính – Tổng hợp', W('hành chính|văn thư|hội nghị|hội thảo|sự kiện|tổng kết|sơ kết|lưu trữ|công văn', 'iu')],
];

// Từ ngữ thường ngày -> văn phong hành chính
const STYLE: [RegExp, string][] = [
  [/(?<![\p{L}\d])p\.\s?(?=\p{L})/giu, 'phòng '], [W('cty'), 'Công ty'], [W('ko|k'), 'không'], [W('đc'), 'được'], [W('vs'), 'với'],
  [W('nv'), 'nhân viên'], [W('kh'), 'khách hàng'], [W('làm xong'), 'hoàn thành'], [W('xong'), 'hoàn thành'],
  [/^\s*làm(?![\p{L}\d])/iu, 'Triển khai'], [W('làm'), 'thực hiện'], [W('sếp'), 'lãnh đạo'], [W('tầm'), 'khoảng'], [W('dùng'), 'sử dụng'],
  [W('cho kịp'), 'bảo đảm tiến độ'], [W('gấp'), 'khẩn trương'], [W('ok'), ''], [W('app'), 'ứng dụng'], [W('team'), 'nhóm'],
  [W('sales'), 'kinh doanh'], [W('deadline'), 'thời hạn'], [W('fix'), 'khắc phục'], [W('check'), 'kiểm tra'], [W('meeting'), 'cuộc họp'],
  [W('report'), 'báo cáo'], [W('setup'), 'thiết lập'], [W('data'), 'dữ liệu'],
];
const PURPOSE_VERB = W('giảm|tăng|nâng|bảo đảm|đảm bảo|phục vụ|hỗ trợ|tiết kiệm|rút ngắn|cải thiện|hoàn thành|đáp ứng|thực hiện|triển khai|xây dựng|nâng cao|tối ưu', 'iu');

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export function formalize(s: string) {
  let x = s;
  STYLE.forEach(([r, v]) => { x = x.replace(r, v); });
  return x.replace(/[ \t]+/g, ' ').replace(/\s+([,.;:])/g, '$1').replace(/,\s*,/g, ',').trim();
}
function sentence(s: string) { const t = cap(s.trim()).replace(/[\s.;,]+$/, ''); return t ? t + '.' : ''; }

const DATE = /(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?/g;
const QUARTER = /(?:quý|q)\s*(1|2|3|4|i{1,3}|iv)(?![\p{L}\d])(?:\s*(?:năm\s*)?(\d{4}))?/iu;
const TIMEWORDS = /(?:từ|đến|hạn|trước|trong|kết thúc|bắt đầu|hoàn thành)?\s*(?:ngày\s*)?\d{1,2}[/.-]\d{1,2}(?:[/.-]\d{2,4})?/giu;

export function draftFromText(raw: string): ProjectDraft {
  const text = formalize(raw.replace(/\r/g, '').trim());
  // ngày tháng: năm thiếu thì lấy năm của mốc sau, nếu không có thì năm hiện tại
  const found: { d: number; m: number; y?: string }[] = []; let mt: RegExpExecArray | null;
  while ((mt = DATE.exec(text))) found.push({ d: +mt[1], m: +mt[2], y: mt[3] });
  const now = String(new Date().getFullYear());
  const dates = found.map((x, i) => {
    const y = x.y || found.slice(i + 1).find((z) => z.y)?.y || now; const yy = y.length === 2 ? '20' + y : y;
    return x.d >= 1 && x.d <= 31 && x.m >= 1 && x.m <= 12 ? `${yy}-${String(x.m).padStart(2, '0')}-${String(x.d).padStart(2, '0')}` : null;
  }).filter(Boolean) as string[];
  const qm = text.match(QUARTER);
  let end = dates.length > 1 ? dates[1] : /(đến|hạn|trước|kết thúc|hoàn thành)\s*(ngày)?\s*\d/iu.test(text) ? dates[0] || null : null;
  let start = dates.length > 1 ? dates[0] : end ? null : dates[0] || null;
  if (!end && qm) { const q = ({ i: 1, ii: 2, iii: 3, iv: 4 } as Record<string, number>)[qm[1].toLowerCase()] || +qm[1]; const y = qm[2] || now; end = `${y}-${String(q * 3).padStart(2, '0')}-${[31, 30, 30, 31][q - 1]}`; }
  if (start && end && start > end) [start, end] = [end, start];

  const clean = (s: string) => s.replace(TIMEWORDS, '').replace(QUARTER, '').replace(W('khẩn trương|ưu tiên cao|ưu tiên thấp|quan trọng'), '').replace(/\s*,\s*(,|$)/g, '$1').replace(/[ \t]+/g, ' ').replace(/^[,\s]+|[,\s]+$/g, '');
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const bullets = lines.filter((l) => /^[-*•+]/.test(l)).map((l) => clean(l.replace(/^[-*•+]\s*/, '')));
  const plain = clean(lines.filter((l) => !/^[-*•+]/.test(l)).join(' '));
  const purposeM = plain.match(/(?:nhằm|để|với mục tiêu|mục tiêu(?: là)?)\s+([^.;]+)/iu);
  const head = plain.split(/[.;!?]\s+/)[0];
  let name = head.split(/\s*(?:,|\s-\s|–|:)\s*|\s+(?:để|nhằm|với mục tiêu|mục tiêu|do)\s+/iu)[0].replace(/^(dự án|nhiệm vụ|việc)\s+/iu, '').trim();
  name = name.replace(/((?:phòng|ban|khối|trung tâm|chi nhánh|bộ phận)\s+)([\p{L}\s]+)$/iu, (_, a, b) => cap(a) + cap(b.trim()));
  name = cap(name || 'Dự án mới').replace(/[.;,]+$/, '');

  const outcomeRe = /(kết quả|đạt|giảm|tăng|tiết kiệm|\d+\s*%)/iu;
  const outcomes = bullets.filter((b) => outcomeRe.test(b)).map((b) => cap(b).replace(/[.;]+$/, ''));
  let purpose = purposeM ? purposeM[1].trim().replace(/[.,;]+$/, '') : '';
  if (purpose && !PURPOSE_VERB.test(purpose.split(' ').slice(0, 2).join(' '))) purpose = 'phục vụ ' + purpose;
  const rest = plain.split(/[.;!?]\s+/).slice(1).map(sentence);
  const description = [purpose ? sentence('Nhằm ' + purpose) : '', ...rest, ...bullets.filter((b) => !outcomeRe.test(b)).map(sentence)].filter(Boolean).join(' ');

  const cats = CATEGORIES.filter(([, r]) => r.test(raw)).map(([c]) => c);
  const category = cats[0] || 'Hành chính – Tổng hợp';
  const unitM = text.match(/(?:cho|của|tại|thuộc|phối hợp với|chủ trì:?)\s+((?:phòng|ban|khối|trung tâm|chi nhánh|bộ phận)\s+[\p{L}]+(?:\s+(?!và|để|nhằm|từ|đến|hạn|với)[\p{L}]+){0,2})/iu);
  const codeM = raw.match(/(?<![\p{L}\d])[A-Z]{2,}[-_]\d{2,4}(?:[-_]\d+)?(?![\p{L}\d])/u);
  const priority: Priority = /(gấp|khẩn|ưu tiên cao|quan trọng|trọng điểm)/iu.test(raw) ? 'high' : /(không gấp|ưu tiên thấp|khi rảnh)/iu.test(raw) ? 'low' : 'mid';
  const status: Status = /(đã hoàn thành|đã xong|hoàn tất)/iu.test(raw) ? 'done' : /(chưa bắt đầu|dự kiến|sắp|kế hoạch)/iu.test(raw) ? 'todo' : /(tạm dừng|tạm hoãn)/iu.test(raw) ? 'hold' : 'doing';
  return {
    name, category, description, outcomes: outcomes.join('\n'), unit: unitM ? cap(unitM[1].split(' ')[0]) + ' ' + cap(unitM[1].split(' ').slice(1).join(' ')) : '', code: codeM ? codeM[0] : '',
    start_date: start, end_date: end, priority, status, tags: [...new Set(cats)].join(', '),
  };
}
