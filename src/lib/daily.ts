// Phân tích nội dung nhập hằng ngày thành các mục có cấu trúc.
import { formalize } from './normalize';
import type { Goal, Project, Task } from './types';

export type Kind = 'done' | 'doing' | 'plan' | 'issue' | 'goal' | 'note';
export const KIND: Record<Kind, string> = { done: 'Đã xong', doing: 'Đang làm', plan: 'Kế hoạch', issue: 'Vướng mắc', goal: 'Cập nhật chỉ tiêu', note: 'Ghi chú' };

export interface Item {
  key: string; raw: string; kind: Kind; title: string; projectId: string; taskId: string; goalId: string;
  amount: number | null; progress: number | null; hours: number | null; due: string | null; detail: string;
  startDate: string; startTime: string; doneDate: string;
}

const B = (w: string) => new RegExp(`(?<![\\p{L}\\d])(?:${w})(?![\\p{L}\\d])`, 'iu');
// Từ khóa nhận diện. Thứ tự ưu tiên và vị trí (đầu câu hay giữa câu) được xử lý trong classify().
const ISSUE = B('vướng|vướng mắc|khó khăn|bị lỗi|lỗi|bị trả|bị trả lại|bị chậm|bị từ chối|bị hỏng|hỏng|thiếu|tắc|ách tắc|phát sinh|không kịp|trễ hạn|chậm tiến độ|quá hạn|rủi ro|sự cố|không liên lạc được|không phản hồi');
const RESOLVE = B('xử lý|khắc phục|sửa|sửa xong|giải quyết|tháo gỡ|fix|bổ sung|hoàn thiện|đã có|nhận được|cập nhật');
const BLOCKED = B('chưa (?:có|được|cấp|nhận|nhận được|phản hồi|trả lời|duyệt|phê duyệt|ký|cung cấp|bố trí|thống nhất|gửi|chuyển)');
const NOT_DONE = B('chưa xong|chưa hoàn thành|chưa hoàn tất|chưa làm|chưa xử lý|chưa triển khai|còn dở|dở dang|làm tiếp');
const PLAN_LEAD = /^(?:sẽ|dự kiến|kế hoạch|lên kế hoạch|chuẩn bị|cần|phải|định|ngày mai|mai|sáng mai|chiều mai|tối mai|ngày kia|tuần sau|tuần tới|tháng sau|tháng tới|cuối tuần|sắp|lên lịch|todo)(?![\p{L}\d])/iu;
const PLAN = B('sẽ|dự kiến|ngày mai|sáng mai|chiều mai|tuần sau|tuần tới|tháng sau|tháng tới|lên lịch|chuẩn bị');
const DONE_LEAD = /^(?:đã|xong|hoàn thành|hoàn tất|đã xong)(?![\p{L}\d])/iu;
const DONE = B('đã|xong|xong rồi|hoàn thành|hoàn tất|ban hành|bàn giao|nghiệm thu|chốt xong|ký xong|đã duyệt');
const DOING_LEAD = /^(?:đang|tiếp tục|vẫn đang|còn đang)(?![\p{L}\d])/iu;
const DOING = B('đang|tiếp tục|đang làm|đang triển khai');
const WAIT = /^(?:đang chờ|còn chờ|chờ|đợi|đang đợi)(?![\p{L}\d])/iu;

// Dòng tiêu đề mục ("Hôm nay:", "Kế hoạch ngày mai:", "Vướng mắc:") đặt loại mặc định cho các dòng bên dưới
const SUF = String.raw`(?:\s+(?:hôm nay|ngày mai|mai|tuần này|tuần sau|tuần tới|tháng này|tháng sau|tới|tiếp theo|trong ngày|ngày \d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?))*`;
const HEADS: [RegExp, Kind][] = [
  [/^(?:vướng mắc|vướng|khó khăn|tồn tại|vấn đề|rủi ro|khó khăn vướng mắc|khó khăn, vướng mắc)$/iu, 'issue'],
  [new RegExp(String.raw`^(?:kế hoạch|việc cần làm|cần làm|dự kiến|sắp tới|ngày mai|mai|tuần sau|tuần tới|tháng sau|to ?do|kế hoạch tiếp theo|nhiệm vụ tiếp theo|phương hướng)${SUF}$`, 'iu'), 'plan'],
  [new RegExp(String.raw`^(?:đang làm|đang thực hiện|việc đang làm|đang triển khai|tiến độ|việc dở dang)${SUF}$`, 'iu'), 'doing'],
  [new RegExp(String.raw`^(?:chỉ tiêu|kpi|số liệu|kết quả chỉ tiêu)${SUF}$`, 'iu'), 'goal'],
  [/^(?:ghi chú|lưu ý|đề xuất|kiến nghị|đề xuất kiến nghị|khác)$/iu, 'note'],
  [new RegExp(String.raw`^(?:hôm nay|hôm qua|sáng nay|chiều nay|đã làm|việc đã làm|đã xong|đã hoàn thành|việc đã hoàn thành|hoàn thành|kết quả|kết quả thực hiện|công việc hôm nay|công việc đã làm|nhật ký|báo cáo ngày|tuần này)${SUF}$`, 'iu'), 'done'],
];
function heading(line: string): { kind: Kind; ctx: string; rest: string } | null {
  const m = line.match(/^([^:：]{2,48})[:：]\s*(.*)$/u);
  const head = (m ? m[1] : line).trim().replace(/[.\s]+$/, ''); const rest = m ? m[2].trim() : '';
  if (!m && head.split(/\s+/).length > 4) return null;
  for (const [re, k] of HEADS) if (re.test(head)) return { kind: k, ctx: head, rest };
  return null;
}

// Viết tắt có dấu chấm không được coi là hết câu
const ABBR = /(?:^|\s)(?:TP|Tp|tp|Q|P|ThS|TS|PGS|GS|BS|KS|CN|Mr|Ms|Dr|St|vd|VD|v\.v|Cty|cty|UBND|BQL|HĐQT)\.$/u;
// Mệnh đề nối tiếp bắt đầu bằng các từ này là một việc mới, không phải phần mô tả của việc trước
const NEWCLAUSE = /^(?:đã|đang|sẽ|tiếp tục|chuẩn bị|dự kiến|ngày mai|mai|sáng mai|chiều mai|sáng nay|chiều nay|tối nay|sáng|chiều|tối|trưa|buổi sáng|buổi chiều|sau đó|tuần sau|tuần tới|vướng|khó khăn|họp|gửi|làm|soạn|soạn thảo|lập|viết|nộp|trình|trình ký|ký|kiểm tra|rà soát|gặp|tiếp khách|xử lý|cập nhật|tổng hợp|hoàn thiện|khảo sát|liên hệ|gọi|trao đổi|đào tạo|tham dự|tham gia|phối hợp|theo dõi|thu thập|nhập|chỉnh sửa|phát hành|đi|thẩm định|phê duyệt|in|lên lịch)(?![\p{L}\d])/iu;
// Mệnh đề nhận xét gắn với việc ngay trước (chờ duyệt, được 60%, cần thêm 2 ngày…)
const REMARK = /^(?:đang chờ|còn chờ|chờ|đợi|xong \d|được \d|đạt \d|khoảng \d|\d{1,3}\s*%|cần thêm|còn thiếu|còn \d|chưa xong|chưa hoàn thành|nhưng|tuy nhiên|do |vì )/iu;

interface Seg { text: string; bullet: boolean; blankBefore: boolean }
function splitLines(text: string): Seg[] {
  const out: Seg[] = []; let blank = false;
  for (const line0 of text.replace(/\r/g, '').split('\n')) {
    const bm = line0.match(/^\s*(?:[-*•+–—>]+|\d{1,2}[.)](?![\d/])|[a-zđ][.)])\s*/iu);
    const line = (bm ? line0.slice(bm[0].length) : line0).trim();
    if (!line) { blank = true; continue; }
    const first = out.length; const bullet = !!bm;
    // tách câu ở dấu chấm hết câu và dấu chấm phẩy, bỏ qua viết tắt
    const sents: string[] = [];
    for (const piece of line.split(/;\s*/)) {
      let cur = '';
      for (const bit of piece.split(/(?<=[.!?])\s+(?=\p{Lu}|\d)/u)) { cur = cur ? cur + ' ' + bit : bit; if (!ABBR.test(cur)) { sents.push(cur); cur = ''; } }
      if (cur) sents.push(cur);
    }
    for (const sent of sents) {
      // tách tiếp ở dấu phẩy / "và" / "rồi" khi vế sau là một việc mới có từ chỉ trạng thái
      const bits = sent.split(/\s*,\s*|\s+(?=(?:và|rồi|sau đó)\s+(?:đã|đang|sẽ|tiếp tục|chuẩn bị|mai|ngày mai)(?![\p{L}\d]))/u);
      let cur = '';
      for (let b of bits) {
        b = b.replace(/^(?:và|rồi)\s+/u, '');
        if (cur && NEWCLAUSE.test(b) && !REMARK.test(b) && cur.split(/\s+/).length >= 2) { out.push({ text: cur, bullet, blankBefore: false }); cur = b; } else cur = cur ? cur + ', ' + b : b;
      }
      if (cur) out.push({ text: cur, bullet, blankBefore: false });
    }
    if (out[first]) out[first].blankBefore = blank;
    blank = false;
  }
  return out.map((l) => ({ ...l, text: l.text.replace(/[.;,\s]+$/, '').trim() })).filter((l) => l.text.length > 2);
}

function classify(body: string, raw: string, sec: Kind | null, pct: number | null): Kind {
  const lead = body.replace(/^(?:hôm nay|sáng nay|chiều nay|tối nay|hôm qua|mình|tôi|em|anh|chị|nhóm|team)[,:]?\s+/iu, '').trim();
  const ri = raw.search(RESOLVE), ii = raw.search(ISSUE);
  const resolved = ri >= 0 && (ii < 0 || ri < ii) && !BLOCKED.test(raw);
  if (sec === 'issue' || sec === 'note') return DONE_LEAD.test(lead) && resolved ? 'done' : sec;
  if (BLOCKED.test(raw) || WAIT.test(lead)) return 'issue';
  if (ISSUE.test(raw) && !resolved) return 'issue';
  if (sec === 'plan') return DONE_LEAD.test(lead) && /^đã/iu.test(lead) ? 'done' : 'plan';
  if (DONE_LEAD.test(lead)) return pct !== null && pct < 100 ? 'doing' : 'done';
  if (DOING_LEAD.test(lead) || NOT_DONE.test(raw)) return 'doing';
  if (PLAN_LEAD.test(lead)) return 'plan';
  if (pct !== null && pct < 100) return 'doing';
  if (PLAN.test(raw) && !DONE.test(raw)) return 'plan';
  if (DOING.test(raw) && !DONE.test(raw)) return 'doing';
  if (DONE.test(raw)) return 'done';
  return sec === 'goal' ? 'done' : sec || 'done';
}

const norm = (s: string) => s.toLowerCase().normalize('NFC').replace(/[^\p{L}\d\s]/gu, ' ').split(/\s+/).filter((w) => w.length > 1);
const STOP = new Set(['và', 'của', 'cho', 'các', 'những', 'với', 'trong', 'theo', 'đã', 'đang', 'xong', 'hoàn', 'thành', 'việc', 'công', 'dự', 'án', 'ngày', 'mai', 'sẽ', 'cần', 'tại', 'từ', 'đến', 'về', 'một', 'là', 'được', 'có', 'không', 'phòng', 'ban', 'sở', 'khối', 'trung', 'tâm', 'sang', 'cho', 'gửi', 'làm']);
const toks = (s: string) => new Set(norm(s).filter((w) => !STOP.has(w)));
function sim(a: Set<string>, b: Set<string>) { if (!a.size || !b.size) return 0; let n = 0; a.forEach((w) => { if (b.has(w)) n++; }); return n / Math.min(a.size, b.size); }
/** Độ khớp giữa câu nhập và tên một công việc: cần trùng ít nhất 2 từ có nghĩa (hoặc trùng hết tên việc nếu tên chỉ có 1–2 từ dài). */
function match(line: Set<string>, task: Set<string>) {
  if (!line.size || !task.size) return 0; let n = 0; task.forEach((w) => { if (line.has(w)) n++; });
  if (n < 2 && !(n === task.size && [...task].every((w) => w.length >= 4))) return 0;
  return Math.max(n / task.size, (2 * n) / (line.size + task.size));
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function dueOf(s: string, today: string): string | null {
  const m = s.match(/(?<![\d.,/])(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}|\d{2}))?(?![\d/])/);
  if (m && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12) { const y = m[3] ? (m[3].length === 2 ? '20' + m[3] : m[3]) : today.slice(0, 4); return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; }
  const d = new Date(today + 'T00:00:00');
  if (B('ngày mai|mai').test(s)) { d.setDate(d.getDate() + 1); return iso(d); }
  if (B('ngày kia').test(s)) { d.setDate(d.getDate() + 2); return iso(d); }
  if (B('tuần sau|tuần tới').test(s)) { d.setDate(d.getDate() + 7); return iso(d); }
  if (B('cuối tuần').test(s)) { d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7)); return iso(d); }
  if (B('tháng sau|tháng tới').test(s)) { d.setMonth(d.getMonth() + 1); return iso(d); }
  return null;
}

const STRIP = [
  /^(hôm nay|sáng nay|chiều nay|tối nay|sáng|chiều|tối)[,:]?\s*/iu, /^(đã|đang|sẽ|cần|phải|tiếp tục|dự kiến)\s+/iu, /^(hoàn thành|hoàn tất|xong)\s+/iu, /^(mình|tôi|em|anh|chị|team|nhóm)\s+/iu, /^(ngày mai|mai|tuần sau|tuần tới|cuối tuần|tháng sau)[,:]?\s+/iu, /^(vướng mắc|vướng|khó khăn)\s*[:,-]\s*/iu,
  /\s*(xong rồi|xong|rồi|hoàn thành|hoàn tất)\s*$/iu, /\s*\(?\d+(?:[.,]\d+)?\s*(h|giờ|tiếng)\)?\s*$/iu, /\s*(được|đạt|khoảng)?\s*\d{1,3}\s*%\s*$/iu, /\s+(được|đạt)\s*$/iu, /[,\s]+(đang|đã|được|đang được|xong|hoàn thành)\s*$/iu,
  /\s*(vào\s+)?(ngày mai|mai|tuần sau|tuần tới|cuối tuần|tháng sau)\s*$/iu, /\s*(trước|hạn|đến)\s*(ngày\s*)?\d{1,2}[/.-]\d{1,2}([/.-]\d{2,4})?\s*$/iu,
];
function cleanTitle(s: string, plan = false) {
  const lead = plan ? s.trim().match(/^(hoàn thành|hoàn tất)\s+/iu) : null;
  s = s.replace(/[,\s]*(?:xong|được|đạt|khoảng)?\s*\d{1,3}\s*%/giu, ' ').replace(B('xong rồi|xong|chưa xong'), ' ').replace(/\s{2,}/g, ' ');
  let t = formalize(s.trim().replace(/^làm\s+(báo cáo|tờ trình|hồ sơ|kế hoạch|văn bản|công văn|biên bản|dự toán)/iu, 'lập $1'));
  for (let k = 0; k < 3; k++) STRIP.forEach((r) => { t = t.replace(r, ''); });
  t = t.replace(/^(đã|đang|sẽ)\s+/iu, '').replace(/[.;,:\s\-–—]+$/, '').trim();
  if (lead && t) t = 'hoàn thành ' + t.charAt(0).toLowerCase() + t.slice(1);
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const TIME = /(?:(?:bắt đầu|bắt đầu từ|bắt đầu lúc|từ|lúc|vào lúc)\s+(\d{1,2})\s*(?:h|giờ|:)\s*(\d{2})?(?:\s*(sáng|chiều|tối))?)|(?<![\d/.-])(\d{1,2}):(\d{2})(?![\d/])|(?<![\d/.-])(\d{1,2})h(\d{2})(?!\d)/iu;
const SDATE = /(?:bắt đầu|bắt đầu từ|khởi động|từ)\s+(?:ngày\s+)?(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?/iu;
const REL: [RegExp, number][] = [[B('hôm kia'), -2], [B('hôm qua'), -1]];
const WD = /(?:từ\s+)?thứ\s*(hai|ba|tư|năm|sáu|bảy|2|3|4|5|6|7)(?:\s+tuần trước)?|chủ nhật(?:\s+tuần trước)?/iu;
const WDN: Record<string, number> = { hai: 1, '2': 1, ba: 2, '3': 2, 'tư': 3, '4': 3, 'năm': 4, '5': 4, 'sáu': 5, '6': 5, 'bảy': 6, '7': 6 };

/** Ngày và giờ bắt đầu ghi trong câu: "từ 8h30", "lúc 14:00", "bắt đầu 2/12", "hôm qua", "thứ hai". */
export function startOf(raw: string, day: string): { date: string | null; time: string; end: string; on: boolean; rest: string } {
  let rest = raw, date: string | null = null, time = '', end = '', on = false;
  const tm = rest.match(TIME);
  if (tm) {
    let h = +(tm[1] ?? tm[4] ?? tm[6]); const m = +(tm[2] ?? tm[5] ?? tm[7] ?? 0);
    if (tm[3] && /chiều|tối/i.test(tm[3]) && h < 12) h += 12;
    if (h < 24 && m < 60) { time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; rest = rest.replace(tm[0], ' '); }
  }
  const dm = rest.match(SDATE);
  if (dm) { const y = dm[3] ? (dm[3].length === 2 ? '20' + dm[3] : dm[3]) : day.slice(0, 4); date = `${y}-${dm[2].padStart(2, '0')}-${dm[1].padStart(2, '0')}`; if (date > day && !dm[3]) date = `${+y - 1}${date.slice(4)}`; rest = rest.replace(dm[0], ' '); }
  for (const [re, n] of REL) if (!date && re.test(rest)) { const d = new Date(day + 'T00:00:00'); d.setDate(d.getDate() + n); date = iso(d); on = true; rest = rest.replace(re, ' '); }
  const wd = !date && rest.match(WD);
  if (wd) { const want = wd[1] ? WDN[wd[1].toLowerCase()] : 0; const d = new Date(day + 'T00:00:00'); let back = (d.getDay() - want + 7) % 7; if (/tuần trước/i.test(wd[0])) back += back ? 7 : 7; d.setDate(d.getDate() - back); date = iso(d); on = true; rest = rest.replace(wd[0], ' '); }
  const et = rest.match(/(?:xong|kết thúc|đến|tới)\s*(?:lúc\s*)?(\d{1,2})\s*(?:h|giờ|:)\s*(\d{2})?(?!\s*(?:tiếng|giờ đồng hồ))/iu);
  if (et && time) { const h = +et[1], m = +(et[2] || 0); if (h < 24 && m < 60) { end = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; rest = rest.replace(et[0], ' '); } }
  return { date, time, end, on, rest: rest.replace(/\s{2,}/g, ' ').replace(/\s+([,.;])/g, '$1').trim() };
}

export function parseDaily(text: string, ctx: { projects: Project[]; tasks: Task[]; goals: Goal[]; today: string; uid?: string }): Item[] {
  const pTok = ctx.projects.map((p) => ({ p, t: toks(p.name + ' ' + (p.code || '') + ' ' + (p.tags || '')) }));
  const open = ctx.tasks.filter((t) => t.status !== 'done' || t.done_date === ctx.today);
  const tTok = open.map((t) => ({ t, k: toks(t.title) }));
  let sec: Kind | null = null, secDue: string | null = null, secBullets = false, secCount = 0; const items: Item[] = [];
  splitLines(text).forEach((seg, i) => {
    let line = seg.text;
    // một mục kết thúc khi gặp dòng trống sau các ý của nó, hoặc dòng không gạch đầu dòng sau danh sách gạch đầu dòng
    if (sec && secCount && (seg.blankBefore || (secBullets && !seg.bullet))) { sec = null; secDue = null; }
    const h = heading(line);
    if (h) { sec = h.kind; secDue = h.kind === 'plan' ? dueOf(h.ctx, ctx.today) : null; secBullets = false; secCount = 0; if (!h.rest) return; line = h.rest; }
    else if (sec) { secCount++; if (seg.bullet) secBullets = true; }
    // tách phần nhận xét (", đang chờ duyệt", ", cần thêm 2 ngày") khỏi tên việc
    const rem: string[] = []; const raw = line;
    const colon = line.match(/^([^:：]{6,80})[:：]\s*(.+)$/u);
    if (colon && colon[1].trim().split(/\s+/).length >= 2 && !/\d$/.test(colon[1])) { rem.push(colon[2].trim()); line = colon[1].trim() + (DONE.test(colon[2]) && !DONE.test(colon[1]) ? ' xong' : ''); }
    const cl = line.split(/\s*,\s*/); let core = cl[0];
    cl.slice(1).forEach((c) => { if (REMARK.test(c) && core.split(/\s+/).length >= 2) rem.push(c); else core += ', ' + c; });
    const st = startOf(core, ctx.today); const body = st.rest;
    const lt = toks(core);
    const pm = raw.match(/(\d{1,3})\s*%/); const pct = pm ? Math.min(100, +pm[1]) : null;
    const hm = body.match(/(\d+(?:[.,]\d+)?)\s*(?:h|giờ|tiếng)(?![\p{L}\d])/iu);
    const span = st.time && st.end ? (() => { const [a, b] = [st.time, st.end].map((x) => +x.slice(0, 2) * 60 + +x.slice(3)); return b > a ? Math.round((b - a) / 15) / 4 : null; })() : null;
    const hours = hm ? parseFloat(hm[1].replace(',', '.')) : span;
    let kind = classify(core, raw, sec, pct);
    // khớp công việc có sẵn
    const bestT = tTok.map((x) => ({ ...x, s: match(lt, x.k) })).sort((a, b) => b.s - a.s)[0];
    const task = bestT && bestT.s >= (kind === 'issue' ? 0.5 : 0.6) ? bestT.t : null;
    const bestP = pTok.map((x) => ({ ...x, s: sim(lt, x.t) })).sort((a, b) => b.s - a.s)[0];
    // mã dự án viết tắt (CRM, ERP…) xuất hiện trong câu là dấu hiệu mạnh
    const acr = (raw.match(/(?<![\p{L}\d])[A-Z][A-Z0-9]{2,}(?![\p{L}\d])/gu) || []).map((a) => a.toLowerCase());
    const byAcr = acr.length ? ctx.projects.find((p) => acr.some((a) => (p.code || '').toLowerCase() === a || toks(p.name).has(a))) : undefined;
    const pShared = bestP ? [...lt].filter((w) => bestP.t.has(w)).length : 0;
    const projectId = task?.project_id || byAcr?.id || (bestP && (pShared >= 3 || (pShared >= 2 && bestP.s >= 0.6)) ? bestP.p.id : '');
    // chỉ tiêu: có số lượng + đơn vị trùng đơn vị của chỉ tiêu
    let goalId = '', amount: number | null = null;
    if (kind === 'done' || kind === 'doing' || sec === 'goal') {
      for (const g of ctx.goals) {
        if (!g.unit) continue;
        const m = raw.match(new RegExp(`(?<![\\d.,])(\\d+(?:[.,]\\d+)?)\\s*${g.unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'iu'));
        if (m && (sim(lt, toks(g.name)) >= 0.25 || !goalId)) { goalId = g.id; amount = parseFloat(m[1].replace(',', '.')); if (sim(lt, toks(g.name)) >= 0.25) break; }
      }
      if (goalId && !task) kind = 'goal';
    }
    if (kind === 'goal' && !goalId) kind = 'done';
    const title = cleanTitle(body.replace(/^[,;:\s]+|[,;:\s]+$/g, '').replace(/^(?:vướng mắc|vướng|khó khăn|kế hoạch|ghi chú)\s*[:,-]\s*/iu, ''), kind === 'plan') || core;
    const remark = rem.map((r) => formalize(r)).join('; ');
    const detail = kind === 'issue' ? [title, remark].filter(Boolean).join('; ') : remark;
    const due = kind === 'plan' ? dueOf(body, ctx.today) || secDue || (() => { const d = new Date(ctx.today + 'T00:00:00'); d.setDate(d.getDate() + 1); return iso(d); })() : dueOf(body, ctx.today);
    items.push({
      key: 'i' + i + '-' + raw.length, raw, kind, title, projectId, taskId: task?.id || '', goalId, amount,
      progress: pct, hours,
      startDate: st.date || (kind === 'plan' ? due || ctx.today : ctx.today), startTime: st.time, doneDate: st.on && st.date ? st.date : ctx.today,
      due, detail,
    });
  });
  return items;
}
