import { Goal, PR, Profile, Project, ST, Task, Workspace } from './types';
import { addDays, buckets, daysBetween, lcFirst, neighbour, period, Period, PeriodType, today, vn } from './dates';

export const SECS = {
  cover: 'Trang bìa', kpi: 'Tổng quan số liệu', cmp: 'So sánh kỳ trước', chart: 'Biểu đồ', prog: 'Tiến độ dự án',
  goals: 'Chỉ tiêu KPI', done: 'Kết quả đạt được', doing: 'Đang triển khai', issue: 'Khó khăn, vướng mắc',
  plan: 'Kế hoạch kỳ tới', prop: 'Đề xuất, kiến nghị', sig: 'Chữ ký',
  hl: 'Điểm nổi bật', status: 'Tình trạng dự án', closure: 'Thông tin tổng kết dự án', variance: 'Chênh lệch kế hoạch – thực tế',
  gap: 'Khoảng cách tới mục tiêu', people: 'Khối lượng & hiệu suất nhân sự', time: 'Thời gian làm việc', risk: 'Danh sách rủi ro',
  log: 'Nhật ký làm việc', plant: 'Bảng kế hoạch chi tiết',
} as const;

/** Kho báo cáo: mỗi loại có cấu trúc riêng. Tham khảo các loại báo cáo quản lý dự án phổ biến (status, executive, variance, workload, timesheet, risk, closure…). */
export const KINDS = {
  periodic: { name: 'Báo cáo định kỳ tổng hợp', desc: 'Báo cáo tuần, tháng, quý, năm đầy đủ: số liệu, kết quả, vướng mắc, kế hoạch.', for: 'Báo cáo định kỳ lên cấp trên', title: '', secs: ['cover', 'kpi', 'cmp', 'chart', 'prog', 'goals', 'done', 'doing', 'issue', 'plan', 'prop', 'sig'] },
  exec: { name: 'Tóm tắt cho lãnh đạo', desc: 'Một trang: con số chính, điểm nổi bật, tình trạng dự án, rủi ro cần quyết định.', for: 'Lãnh đạo đọc nhanh trong 2 phút', title: 'Báo cáo tóm tắt', secs: ['kpi', 'hl', 'status', 'risk', 'prop', 'sig'] },
  status: { name: 'Tình trạng dự án', desc: 'Sức khỏe từng dự án (đúng tiến độ, có rủi ro, chậm), việc đã xong, đang làm, sắp đến hạn.', for: 'Họp tiến độ dự án hằng tuần', title: 'Báo cáo tình trạng dự án', secs: ['cover', 'kpi', 'status', 'chart', 'done', 'doing', 'risk', 'plant', 'sig'] },
  variance: { name: 'Chênh lệch kế hoạch – thực tế', desc: 'So sánh hạn kế hoạch với ngày hoàn thành thực tế: sớm, đúng, trễ bao nhiêu ngày.', for: 'Đánh giá khả năng giữ tiến độ', title: 'Báo cáo chênh lệch tiến độ', secs: ['kpi', 'variance', 'cmp', 'issue', 'prop', 'sig'] },
  kpi: { name: 'KPI & khoảng cách mục tiêu', desc: 'Kết quả từng chỉ tiêu, còn thiếu bao nhiêu, cần đạt bao nhiêu mỗi tháng để về đích.', for: 'Đánh giá KPI, OKR', title: 'Báo cáo thực hiện chỉ tiêu', secs: ['cover', 'goals', 'gap', 'prog', 'prop', 'sig'] },
  workload: { name: 'Khối lượng & hiệu suất nhân sự', desc: 'Mỗi người: số việc đang giữ, đã xong, tỷ lệ đúng hạn, số giờ, việc trễ.', for: 'Phân bổ nguồn lực, đánh giá nhân sự', title: 'Báo cáo khối lượng công việc nhân sự', secs: ['kpi', 'people', 'time', 'prop', 'sig'] },
  timesheet: { name: 'Thời gian làm việc', desc: 'Tổng giờ làm theo dự án và theo người, tỷ trọng thời gian, việc tốn nhiều giờ nhất.', for: 'Chấm công, tính chi phí nhân lực', title: 'Báo cáo thời gian làm việc', secs: ['time', 'done', 'sig'] },
  risk: { name: 'Rủi ro & vướng mắc', desc: 'Danh sách rủi ro xếp theo mức độ, việc trễ hạn, nguyên nhân và đề xuất xử lý.', for: 'Báo cáo xin ý kiến chỉ đạo', title: 'Báo cáo rủi ro và vướng mắc', secs: ['kpi', 'risk', 'issue', 'prop', 'sig'] },
  weekly: { name: 'Giao ban / nhật ký công việc', desc: 'Tổng hợp nhật ký nhập hằng ngày, việc đã xong, việc tuần tới. Hợp họp giao ban.', for: 'Họp giao ban tuần', title: 'Báo cáo giao ban', secs: ['kpi', 'log', 'done', 'plan', 'issue', 'sig'] },
  plan: { name: 'Kế hoạch công việc kỳ tới', desc: 'Bảng kế hoạch chi tiết: việc gì, thuộc dự án nào, ai làm, hạn nào, ưu tiên.', for: 'Trình duyệt kế hoạch', title: 'Kế hoạch công việc', secs: ['cover', 'plant', 'goals', 'prop', 'sig'] },
  closure: { name: 'Tổng kết dự án', desc: 'Mục tiêu, kết quả, thời gian kế hoạch và thực tế, việc đã làm, bài học kinh nghiệm.', for: 'Kết thúc, nghiệm thu dự án (chọn một dự án)', title: 'Báo cáo tổng kết dự án', secs: ['cover', 'closure', 'kpi', 'variance', 'goals', 'done', 'prop', 'sig'] },
  personal: { name: 'Báo cáo cá nhân', desc: 'Kết quả của riêng bạn trong kỳ: việc đã xong, giờ làm, việc đang làm, kế hoạch.', for: 'Tự đánh giá, báo cáo với quản lý trực tiếp', title: 'Báo cáo kết quả công việc cá nhân', secs: ['cover', 'kpi', 'chart', 'done', 'doing', 'time', 'plan', 'prop', 'sig'] },
} as const satisfies Record<string, { name: string; desc: string; for: string; title: string; secs: readonly string[] }>;
export type KindKey = keyof typeof KINDS;
export type SecKey = keyof typeof SECS;

export interface ReportOptions {
  type: PeriodType; anchor: string; from?: string; to?: string;
  projectId: string | 'all'; userId: string | 'all'; style: 'formal' | 'modern'; secs: SecKey[]; kind?: KindKey;
}

export interface Stats { done: number; due: number; ontime: number | null; hours: number }
export interface DailyLog { entry_date: string; user_id: string; summary: { kind: string; title: string; start?: string }[] }
export interface ReportModel {
  v: 1; generatedAt: string; style: 'formal' | 'modern'; secs: SecKey[]; kind: KindKey; kindName: string; prop2: string;
  hl: { wins: string[]; risks: string[] };
  status: { name: string; health: 'good' | 'risk' | 'late'; progress: number; expected: number | null; end: string; open: number; late: number; next: string }[];
  closure: { name: string; code: string; unit: string; purpose: string; outcomes: string; start: string; end: string; actualEnd: string; progress: number; total: number; doneAll: number; hours: number; status: string } | null;
  variance: { rows: { title: string; due: string; done: string; diff: number }[]; early: number; ontime: number; late: number; avg: number | null; overdue: { title: string; due: string; days: number }[] };
  gap: { name: string; unit: string; target: number; actual: number; gap: number; pct: number; perMonth: number | null; end: string }[];
  people: { name: string; open: number; done: number; ontime: number | null; hours: number; late: number }[];
  time: { total: number; byProject: { name: string; h: number }[]; byPerson: { name: string; h: number }[]; top: { title: string; h: number }[] };
  risks: { title: string; project: string; who: string; due: string; days: number; level: 'Cao' | 'Trung bình' | 'Thấp'; text: string }[];
  log: { date: string; who: string; items: { kind: string; title: string; start?: string }[] }[];
  plant: { title: string; project: string; who: string; due: string; priority: string; status: string }[];
  period: Period; prev: Period; next: Period;
  header: { parent: string; unit: string; place: string; title: string; recipient: string; author: string; position: string; scope: string };
  k: { done: number; prevDone: number; doing: number; late: number; rate: number | null; projects: number };
  cur: Stats; pst: Stats;
  buckets: { l: string; n: number }[]; bucketUnit: string;
  sc: { done: number; doing: number; late: number; todo: number };
  projects: { name: string; status: string; progress: number; color: string }[];
  goals: { name: string; unit: string; target: number; actual: number; pct: number; verdict: string }[];
  done: { group: string; title: string; date: string; result: string; who: string }[];
  doing: { title: string; project: string; progress: number; due: string; late: boolean; who: string }[];
  issues: { title: string; text: string }[];
  plan: { text: string; due: string }[];
  summary: string; autoSummary: string; proposals: string;
}

export const isLate = (t: Task, ref = today()) => t.status !== 'done' && t.status !== 'hold' && !!t.due_date && t.due_date < ref;

export function projectProgress(p: Project, tasks: Task[]) {
  const ts = tasks.filter((t) => t.project_id === p.id);
  if (!ts.length) return p.progress || 0;
  return Math.round(ts.reduce((s, t) => s + (t.status === 'done' ? 100 : t.progress || 0), 0) / ts.length);
}

export function goalPct(g: Goal) {
  const t = Number(g.target), a = Number(g.actual);
  if (!t) return 0;
  if (g.direction === 'down') return a ? Math.round((t / a) * 100) : 100;
  return Math.round((a / t) * 100);
}
export function goalVerdict(g: Goal, ref = today()) {
  const p = goalPct(g);
  if (p >= 110) return 'Vượt';
  if (p >= 100) return 'Đạt';
  if (g.end_date && g.end_date >= ref) return 'Đang thực hiện';
  return 'Chưa đạt';
}

export interface ReportInput {
  tasks: Task[]; projects: Project[]; goals: Goal[]; workspace: Workspace | null; profile: Profile | null;
  names: Record<string, string>; notes?: { summary?: string; proposals?: string }; logs?: DailyLog[];
}

export function buildReport(o: ReportOptions, d: ReportInput): ReportModel {
  const P = period(o.type, o.anchor, o.from, o.to), prev = neighbour(P, -1), next = neighbour(P, 1);
  const ref = P.e < today() ? addDays(P.e, 1) : today();
  const pmap = Object.fromEntries(d.projects.map((p) => [p.id, p]));
  const pname = (id: string | null) => (id && pmap[id]?.name) || 'Việc chung';
  const who = (t: Task) => (t.assignee_id && d.names[t.assignee_id]) || '';
  const all = d.tasks.filter((t) => (o.projectId === 'all' || t.project_id === o.projectId) &&
    (o.userId === 'all' || t.assignee_id === o.userId || (!t.assignee_id && t.created_by === o.userId)));
  const doneIn = (Q: Period) => all.filter((t) => t.status === 'done' && t.done_date && t.done_date >= Q.s && t.done_date <= Q.e);
  const stats = (Q: Period): Stats => {
    const dn = doneIn(Q), due = all.filter((t) => t.due_date && t.due_date >= Q.s && t.due_date <= Q.e);
    const ot = due.filter((t) => t.status === 'done' && t.done_date && t.done_date <= t.due_date!).length;
    return { done: dn.length, due: due.length, ontime: due.length ? Math.round((ot / due.length) * 100) : null, hours: dn.reduce((s, t) => s + (Number(t.hours) || 0), 0) };
  };
  const done = doneIn(P).sort((a, b) => a.done_date!.localeCompare(b.done_date!));
  const open = all.filter((t) => t.status !== 'done' && (t.start_date || t.due_date || '0') <= P.e);
  const doing = open.filter((t) => t.status === 'doing' || (t.status === 'todo' && t.start_date && t.start_date <= P.e))
    .sort((a, b) => String(a.due_date || '9').localeCompare(b.due_date || '9'));
  const late = open.filter((t) => isLate(t, ref));
  const ontime = done.filter((t) => !t.due_date || t.done_date! <= t.due_date).length;
  const rate = done.length ? Math.round((ontime / done.length) * 100) : null;
  const touched = new Set([...done, ...doing].map((t) => t.project_id));
  const projs = d.projects.filter((p) => (o.projectId === 'all' || p.id === o.projectId) &&
    (touched.has(p.id) || (o.userId === 'all' && p.status !== 'done' && (p.start_date || '0') <= P.e && (!p.end_date || p.end_date >= P.s))));
  const plan = all.filter((t) => t.status !== 'done' && t.status !== 'hold' &&
    ((t.due_date && t.due_date <= next.e) || (t.start_date && t.start_date <= next.e) || t.status === 'doing'))
    .sort((a, b) => String(a.due_date || '9').localeCompare(b.due_date || '9'));
  const goals = d.goals.filter((g) => (o.projectId === 'all' || g.project_id === o.projectId) &&
    (o.userId === 'all' || g.owner_id === o.userId || (!g.owner_id && g.created_by === o.userId)) &&
    (g.start_date || '0') <= P.e && (g.end_date || '9') >= P.s);
  const cur = stats(P), pst = stats(prev);
  const k = { done: done.length, prevDone: doneIn(prev).length, doing: doing.length, late: late.length, rate, projects: projs.length };
  const diff = k.done - k.prevDone;
  const pf = d.profile;
  const subject = o.userId === 'all' ? 'đơn vị' : (d.names[o.userId] || pf?.full_name || 'tôi');
  const auto = `Trong ${lcFirst(P.label)}, ${subject} đã hoàn thành ${k.done} công việc` + (projs.length ? ` thuộc ${projs.length} dự án/nhiệm vụ` : '') +
    (k.prevDone || k.done ? ` (${diff >= 0 ? 'tăng' : 'giảm'} ${Math.abs(diff)} so với ${P.unit} trước)` : '') +
    `; hiện có ${k.doing} công việc đang triển khai` + (k.late ? ` và ${k.late} công việc chậm so với kế hoạch` : ', không có công việc trễ hạn') + '.' +
    (rate !== null ? ` Tỷ lệ hoàn thành đúng hạn đạt ${rate}%.` : '') +
    (cur.hours ? ` Tổng thời gian ghi nhận cho các việc đã hoàn thành là ${cur.hours} giờ.` : '');
  const bk = buckets(P);
  const lateIds = new Set(late.map((t) => t.id));
  const scopeBits = [o.projectId !== 'all' ? 'Dự án: ' + pname(o.projectId) : '', o.userId !== 'all' ? 'Cá nhân: ' + (d.names[o.userId] || '') : ''].filter(Boolean);
  const kind: KindKey = o.kind || 'periodic', K = KINDS[kind];
  const hoursOf = (ts: Task[]) => ts.reduce((s, t) => s + (Number(t.hours) || 0), 0);
  // tình trạng dự án
  const status = projs.map((p) => {
    const ts = all.filter((t) => t.project_id === p.id), prog = projectProgress(p, d.tasks);
    const lt = ts.filter((t) => isLate(t, ref)).length;
    const expected = p.start_date && p.end_date && p.end_date > p.start_date ? Math.max(0, Math.min(100, Math.round((daysBetween(p.start_date, ref) / daysBetween(p.start_date, p.end_date)) * 100))) : null;
    const gapE = expected === null ? 0 : expected - prog;
    const health: 'good' | 'risk' | 'late' = lt > 1 || gapE > 20 || (p.end_date && p.end_date < ref && prog < 100) ? 'late' : lt === 1 || gapE > 5 ? 'risk' : 'good';
    const nx = ts.filter((t) => t.status !== 'done' && t.due_date && t.due_date >= ref).sort((a, b) => a.due_date!.localeCompare(b.due_date!))[0];
    return { name: p.name, health, progress: prog, expected, end: p.end_date || '', open: ts.filter((t) => t.status !== 'done').length, late: lt, next: nx ? `${nx.title} (${vn(nx.due_date)})` : '' };
  });
  // chênh lệch
  const vrows = done.filter((t) => t.due_date).map((t) => ({ title: t.title, due: t.due_date!, done: t.done_date!, diff: daysBetween(t.due_date!, t.done_date!) }));
  const variance = { rows: vrows, early: vrows.filter((x) => x.diff < 0).length, ontime: vrows.filter((x) => x.diff === 0).length, late: vrows.filter((x) => x.diff > 0).length,
    avg: vrows.length ? Math.round((vrows.reduce((s, x) => s + x.diff, 0) / vrows.length) * 10) / 10 : null,
    overdue: late.map((t) => ({ title: t.title, due: t.due_date!, days: daysBetween(t.due_date!, ref) })).sort((a, b) => b.days - a.days) };
  // khoảng cách mục tiêu
  const gap = goals.map((g) => {
    const t = Number(g.target), a = Number(g.actual), gp = g.direction === 'down' ? Math.max(0, a - t) : Math.max(0, t - a);
    const months = g.end_date && g.end_date > ref ? Math.max(1, Math.ceil(daysBetween(ref, g.end_date) / 30)) : null;
    return { name: g.name, unit: g.unit, target: t, actual: a, gap: gp, pct: goalPct(g), perMonth: months && gp && g.direction !== 'down' ? Math.ceil((gp / months) * 10) / 10 : null, end: g.end_date || '' };
  });
  // nhân sự
  const uids = Array.from(new Set(all.map((t) => t.assignee_id || t.created_by).filter(Boolean) as string[]));
  const people = uids.map((u) => {
    const mine = all.filter((t) => (t.assignee_id || t.created_by) === u), dn = mine.filter((t) => t.status === 'done' && t.done_date && t.done_date >= P.s && t.done_date <= P.e);
    const withDue = dn.filter((t) => t.due_date), ot = withDue.filter((t) => t.done_date! <= t.due_date!).length;
    return { name: d.names[u] || 'Thành viên', open: mine.filter((t) => t.status !== 'done').length, done: dn.length, ontime: withDue.length ? Math.round((ot / withDue.length) * 100) : null, hours: hoursOf(dn), late: mine.filter((t) => isLate(t, ref)).length };
  }).sort((a, b) => b.done - a.done);
  // thời gian
  const sumBy = (key: (t: Task) => string) => { const mp: Record<string, number> = {}; done.forEach((t) => { const h = Number(t.hours) || 0; if (h) mp[key(t)] = (mp[key(t)] || 0) + h; }); return Object.entries(mp).map(([name, h]) => ({ name, h })).sort((a, b) => b.h - a.h); };
  const time = { total: hoursOf(done), byProject: sumBy((t) => pname(t.project_id)), byPerson: sumBy((t) => who(t) || 'Chưa giao'), top: done.filter((t) => Number(t.hours)).sort((a, b) => Number(b.hours) - Number(a.hours)).slice(0, 5).map((t) => ({ title: t.title, h: Number(t.hours) })) };
  // rủi ro
  const riskSrc = Array.from(new Map([...late, ...open.filter((t) => t.issue)].map((t) => [t.id, t])).values());
  const risks = riskSrc.map((t) => {
    const days = t.due_date && t.due_date < ref ? daysBetween(t.due_date, ref) : 0;
    const level: 'Cao' | 'Trung bình' | 'Thấp' = days > 7 || (t.priority === 'high' && (days > 0 || !!t.issue)) ? 'Cao' : days > 0 || t.issue ? 'Trung bình' : 'Thấp';
    return { title: t.title, project: pname(t.project_id), who: who(t), due: t.due_date || '', days, level, text: t.issue || (days ? `Chậm ${days} ngày so với hạn, tiến độ ${t.progress || 0}%` : '') };
  }).sort((a, b) => ['Cao', 'Trung bình', 'Thấp'].indexOf(a.level) - ['Cao', 'Trung bình', 'Thấp'].indexOf(b.level) || b.days - a.days);
  // nhật ký
  const log = (d.logs || []).filter((x) => x.entry_date >= P.s && x.entry_date <= P.e && (o.userId === 'all' || x.user_id === o.userId))
    .sort((a, b) => a.entry_date.localeCompare(b.entry_date)).map((x) => ({ date: x.entry_date, who: d.names[x.user_id] || '', items: x.summary || [] }));
  const plant = plan.map((t) => ({ title: t.title, project: pname(t.project_id), who: who(t), due: t.due_date || '', priority: PR[t.priority] || '', status: isLate(t, ref) ? 'Trễ hạn' : ST[t.status] }));
  const cp = o.projectId !== 'all' ? pmap[o.projectId] : undefined;
  const cpt = cp ? d.tasks.filter((t) => t.project_id === cp.id) : [];
  const closure = cp ? { name: cp.name, code: cp.code || '', unit: cp.unit || '', purpose: cp.description || '', outcomes: cp.outcomes || '', start: cp.start_date || '', end: cp.end_date || '',
    actualEnd: cpt.filter((t) => t.done_date).map((t) => t.done_date!).sort().pop() || '', progress: projectProgress(cp, d.tasks), total: cpt.length, doneAll: cpt.filter((t) => t.status === 'done').length, hours: hoursOf(cpt), status: ST[cp.status] } : null;
  const hl = { wins: done.slice().sort((a, b) => (b.priority === 'high' ? 1 : 0) - (a.priority === 'high' ? 1 : 0) || (b.result ? 1 : 0) - (a.result ? 1 : 0)).slice(0, 5).map((t) => t.title + (t.result ? ': ' + t.result : '')),
    risks: risks.slice(0, 3).map((x) => `${x.title}${x.text ? ' – ' + x.text : ''}`) };
  return {
    kind, kindName: K.name, prop2: kind === 'closure' ? 'Bài học kinh nghiệm, kiến nghị' : 'Đề xuất, kiến nghị',
    hl, status, closure, variance, gap, people, time, risks, log, plant,
    v: 1, generatedAt: new Date().toISOString(), style: o.style, secs: o.secs,
    period: P, prev, next,
    header: {
      parent: pf?.parent_unit || '', unit: pf?.unit || d.workspace?.name || '', place: pf?.place || '',
      title: K.title || d.workspace?.report_title || 'Báo cáo kết quả công việc', recipient: d.workspace?.recipient || 'Ban Lãnh đạo',
      author: o.userId !== 'all' ? d.names[o.userId] || pf?.full_name || '' : pf?.full_name || '', position: pf?.position || '', scope: scopeBits.join(' · '),
    },
    k, cur, pst,
    buckets: bk.map((b) => ({ l: b.l, n: all.filter((t) => t.status === 'done' && t.done_date && t.done_date >= b.s && t.done_date <= b.e).length })),
    bucketUnit: bk[0]?.unit || 'kỳ',
    sc: { done: done.length, doing: doing.filter((t) => !lateIds.has(t.id) && t.status === 'doing').length, late: late.length, todo: plan.filter((t) => t.status === 'todo' && !lateIds.has(t.id)).length },
    projects: projs.map((p) => ({ name: p.name, status: ST[p.status], progress: projectProgress(p, d.tasks), color: p.color })),
    goals: goals.map((g) => ({ name: g.name, unit: g.unit, target: Number(g.target), actual: Number(g.actual), pct: goalPct(g), verdict: goalVerdict(g, ref) })),
    done: done.map((t) => ({ group: pname(t.project_id), title: t.title, date: t.done_date!, result: t.result || '', who: who(t) })),
    doing: doing.map((t) => ({ title: t.title, project: pname(t.project_id), progress: t.progress || 0, due: t.due_date || '', late: lateIds.has(t.id), who: who(t) })),
    issues: [
      ...[...done, ...doing].filter((t) => t.issue).map((t) => ({ title: t.title, text: `(${pname(t.project_id)}): ${t.issue}` })),
      ...late.filter((t) => !t.issue).map((t) => ({ title: t.title, text: `: chậm so với hạn ${vn(t.due_date)}, tiến độ ${t.progress || 0}%.` })),
    ],
    plan: plan.map((t) => ({ text: t.next_step ? `${t.next_step} (${t.title})` : t.title, due: t.due_date || '' })),
    summary: d.notes?.summary || auto, autoSummary: auto, proposals: d.notes?.proposals || '',
  };
}

export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
export const fmtNum = (n: number) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(n);
