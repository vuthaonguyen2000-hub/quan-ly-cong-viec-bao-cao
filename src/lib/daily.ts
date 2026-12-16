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
const ISSUE = B('vướng|khó khăn|chưa được|chưa có|bị lỗi|bị trả|bị chậm|bị từ chối|bị hỏng|lỗi|chậm|thiếu|chờ|tắc|vướng mắc|phát sinh|không kịp|trễ');
const PLAN = B('mai|ngày mai|tuần sau|tuần tới|tháng sau|sẽ|dự kiến|kế hoạch|cần|phải|chuẩn bị|sắp|định|lên lịch');
const DONE = B('đã|xong|hoàn thành|hoàn tất|đã gửi|gửi|nộp|ban hành|chốt|ký|bàn giao|nghiệm thu|đã họp|duyệt');
const DOING = B('đang|tiếp tục|triển khai tiếp|đạt được');

const norm = (s: string) => s.toLowerCase().normalize('NFC').replace(/[^\p{L}\d\s]/gu, ' ').split(/\s+/).filter((w) => w.length > 1);
const STOP = new Set(['và', 'của', 'cho', 'các', 'những', 'với', 'trong', 'theo', 'đã', 'đang', 'xong', 'hoàn', 'thành', 'việc', 'công', 'dự', 'án', 'ngày', 'mai', 'sẽ', 'cần', 'tại', 'từ', 'đến', 'về', 'một', 'là', 'được', 'có', 'không', 'phòng', 'ban', 'sở', 'khối', 'trung', 'tâm', 'sang', 'cho', 'gửi', 'làm']);
const toks = (s: string) => new Set(norm(s).filter((w) => !STOP.has(w)));
function sim(a: Set<string>, b: Set<string>) { if (!a.size || !b.size) return 0; let n = 0; a.forEach((w) => { if (b.has(w)) n++; }); return n / Math.min(a.size, b.size); }

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function dueOf(s: string, today: string): string | null {
  const m = s.match(/(?<![\d.,])(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?/);
  if (m) { const y = m[3] ? (m[3].length === 2 ? '20' + m[3] : m[3]) : today.slice(0, 4); return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; }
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
function cleanTitle(s: string) {
  let t = formalize(s.trim().replace(/^làm\s+(báo cáo|tờ trình|hồ sơ|kế hoạch|văn bản|công văn|biên bản|dự toán)/iu, 'lập $1'));
  for (let k = 0; k < 3; k++) STRIP.forEach((r) => { t = t.replace(r, ''); });
  t = t.replace(/^(đã|đang|sẽ)\s+/iu, '').replace(/[.;,:\s]+$/, '').trim();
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
  const parts = text.replace(/\r/g, '').split(/\n+|;\s+|(?<=\.)\s+(?=\p{Lu})/u).map((l) => l.replace(/^[-*•+\d.)\s]+/u, '').trim()).filter((l) => l.length > 2);
  const pTok = ctx.projects.map((p) => ({ p, t: toks(p.name + ' ' + (p.code || '') + ' ' + (p.tags || '')) }));
  const open = ctx.tasks.filter((t) => t.status !== 'done' || t.done_date === ctx.today);
  const tTok = open.map((t) => ({ t, k: toks(t.title) }));
  return parts.map((raw, i) => {
    const st = startOf(raw, ctx.today); const body = st.rest;
    const lt = toks(raw);
    const pct = raw.match(/(\d{1,3})\s*%/); const hm = body.match(/(\d+(?:[.,]\d+)?)\s*(?:h|giờ|tiếng)(?![\p{L}\d])/iu);
    const span = st.time && st.end ? (() => { const [a, b] = [st.time, st.end].map((x) => +x.slice(0, 2) * 60 + +x.slice(3)); return b > a ? Math.round((b - a) / 15) / 4 : null; })() : null;
    const hours = hm ? parseFloat(hm[1].replace(',', '.')) : span;
    let kind: Kind = ISSUE.test(raw) ? 'issue' : PLAN.test(raw) ? 'plan' : DOING.test(raw) || (pct && +pct[1] < 100) ? 'doing' : DONE.test(raw) ? 'done' : 'done';
    // khớp công việc có sẵn
    const bestT = tTok.map((x) => ({ ...x, s: sim(lt, x.k) })).sort((a, b) => b.s - a.s)[0];
    const task = bestT && bestT.s >= (kind === 'issue' ? 0.4 : 0.7) ? bestT.t : null;
    const bestP = pTok.map((x) => ({ ...x, s: sim(lt, x.t) })).sort((a, b) => b.s - a.s)[0];
    // từ viết tắt / mã dự án (CRM, ERP, KPI…) xuất hiện trong câu là dấu hiệu mạnh
    const acr = (raw.match(/\b[A-Z][A-Z0-9]{1,}\b/g) || []).map((a) => a.toLowerCase());
    const byAcr = acr.length ? ctx.projects.find((p) => acr.some((a) => toks(p.name + ' ' + (p.code || '')).has(a))) : undefined;
    const projectId = task?.project_id || byAcr?.id || (bestP && bestP.s >= 0.34 ? bestP.p.id : '');
    // chỉ tiêu: có số lượng + đơn vị trùng đơn vị của chỉ tiêu
    let goalId = '', amount: number | null = null;
    if (kind === 'done' || kind === 'doing') {
      for (const g of ctx.goals) {
        if (!g.unit) continue;
        const m = raw.match(new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*${g.unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'iu'));
        if (m && (sim(lt, toks(g.name)) >= 0.25 || !goalId)) { goalId = g.id; amount = parseFloat(m[1].replace(',', '.')); if (sim(lt, toks(g.name)) >= 0.25) break; }
      }
      if (goalId && !task) kind = 'goal';
    }
    const title = cleanTitle(body.replace(/^[,;:\s]+|[,;:\s]+$/g, '')) || raw;
    const detail = kind === 'issue' ? title : '';
    return {
      key: 'i' + i + '-' + raw.length, raw, kind, title, projectId, taskId: task?.id || '', goalId, amount,
      progress: pct ? Math.min(100, +pct[1]) : null, hours,
      startDate: st.date || (kind === 'plan' ? dueOf(body, ctx.today) || ctx.today : ctx.today), startTime: st.time, doneDate: st.on && st.date ? st.date : ctx.today,
      due: kind === 'plan' ? dueOf(body, ctx.today) || (() => { const d = new Date(ctx.today + 'T00:00:00'); d.setDate(d.getDate() + 1); return iso(d); })() : dueOf(body, ctx.today),
      detail,
    };
  });
}
