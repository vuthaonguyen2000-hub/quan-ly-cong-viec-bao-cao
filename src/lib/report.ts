import { Goal, Profile, Project, ST, Task, Workspace } from './types';
import { addDays, buckets, lcFirst, neighbour, period, Period, PeriodType, today, vn } from './dates';

export const SECS = {
  cover: 'Trang bìa', kpi: 'Tổng quan số liệu', cmp: 'So sánh kỳ trước', chart: 'Biểu đồ', prog: 'Tiến độ dự án',
  goals: 'Chỉ tiêu KPI', done: 'Kết quả đạt được', doing: 'Đang triển khai', issue: 'Khó khăn, vướng mắc',
  plan: 'Kế hoạch kỳ tới', prop: 'Đề xuất, kiến nghị', sig: 'Chữ ký',
} as const;
export type SecKey = keyof typeof SECS;

export interface ReportOptions {
  type: PeriodType; anchor: string; from?: string; to?: string;
  projectId: string | 'all'; userId: string | 'all'; style: 'formal' | 'modern'; secs: SecKey[];
}

export interface Stats { done: number; due: number; ontime: number | null; hours: number }
export interface ReportModel {
  v: 1; generatedAt: string; style: 'formal' | 'modern'; secs: SecKey[];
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
  names: Record<string, string>; notes?: { summary?: string; proposals?: string };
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
  return {
    v: 1, generatedAt: new Date().toISOString(), style: o.style, secs: o.secs,
    period: P, prev, next,
    header: {
      parent: pf?.parent_unit || '', unit: pf?.unit || d.workspace?.name || '', place: pf?.place || '',
      title: d.workspace?.report_title || 'Báo cáo kết quả công việc', recipient: d.workspace?.recipient || 'Ban Lãnh đạo',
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
