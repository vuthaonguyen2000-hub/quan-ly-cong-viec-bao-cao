export const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const pd = (s: string) => new Date(s + 'T00:00:00');
export const today = () => iso(new Date());
export const vn = (s?: string | null) => { if (!s) return ''; const [y, m, d] = s.split('-'); return `${d}/${m}/${y}`; };
export const vns = (s?: string | null) => (s ? vn(s).slice(0, 5) : '');
export const addDays = (s: string, n: number) => { const d = pd(s); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a: string, b: string) => Math.round((pd(b).getTime() - pd(a).getTime()) / 864e5);
export const lines = (s?: string | null) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);
export const lcFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export type PeriodType = 'week' | 'month' | 'quarter' | 'half' | 'year' | 'custom';
export const PT: Record<PeriodType, string> = { week: 'Tuần', month: 'Tháng', quarter: 'Quý', half: '6 tháng', year: 'Năm', custom: 'Tùy chọn' };
export interface Period { type: PeriodType; s: string; e: string; label: string; unit: string }

export function isoWeek(d: Date) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const n = (t.getUTCDay() + 6) % 7; t.setUTCDate(t.getUTCDate() - n + 3);
  const f = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
  return 1 + Math.round(((t.getTime() - f.getTime()) / 864e5 - 3 + ((f.getUTCDay() + 6) % 7)) / 7);
}

export function period(type: PeriodType, anchor: string, from?: string, to?: string): Period {
  const a = pd(anchor), y = a.getFullYear(), m = a.getMonth();
  let s: Date, e: Date, label: string, unit: string;
  if (type === 'week') {
    s = new Date(a); s.setDate(a.getDate() - ((a.getDay() + 6) % 7)); e = new Date(s); e.setDate(s.getDate() + 6);
    label = `Tuần ${isoWeek(s)} (${vns(iso(s))} – ${vn(iso(e))})`; unit = 'tuần';
  } else if (type === 'month') { s = new Date(y, m, 1); e = new Date(y, m + 1, 0); label = `Tháng ${pad(m + 1)}/${y}`; unit = 'tháng'; }
  else if (type === 'quarter') { const q = Math.floor(m / 3); s = new Date(y, q * 3, 1); e = new Date(y, q * 3 + 3, 0); label = `Quý ${['I', 'II', 'III', 'IV'][q]}/${y}`; unit = 'quý'; }
  else if (type === 'half') { const h = m < 6 ? 0 : 1; s = new Date(y, h * 6, 1); e = new Date(y, h * 6 + 6, 0); label = `6 tháng ${h ? 'cuối' : 'đầu'} năm ${y}`; unit = 'kỳ'; }
  else if (type === 'year') { s = new Date(y, 0, 1); e = new Date(y, 11, 31); label = `Năm ${y}`; unit = 'năm'; }
  else { const f = from || anchor, t = to && to >= f ? to : f; return { type, s: f, e: t, label: `Từ ${vn(f)} đến ${vn(t)}`, unit: 'kỳ' }; }
  return { type, s: iso(s), e: iso(e), label, unit };
}

export function shiftAnchor(type: PeriodType, anchor: string, dir: number) {
  const a = pd(anchor);
  if (type === 'week') a.setDate(a.getDate() + 7 * dir);
  else { a.setDate(1); a.setMonth(a.getMonth() + dir * (({ month: 1, quarter: 3, half: 6, year: 12 } as Record<string, number>)[type] || 1)); }
  return iso(a);
}

export function neighbour(P: Period, dir: number): Period {
  if (P.type !== 'custom') return period(P.type, shiftAnchor(P.type, P.s, dir));
  const len = daysBetween(P.s, P.e) + 1; const s = addDays(P.s, dir * len);
  return period('custom', s, s, addDays(s, len - 1));
}

export function buckets(P: Period): { l: string; s: string; e: string; unit: string }[] {
  const out: { l: string; s: string; e: string; unit: string }[] = [];
  const days = daysBetween(P.s, P.e) + 1;
  if (P.type === 'week' || (P.type === 'custom' && days <= 14)) {
    for (let i = 0; i < days; i++) { const d = addDays(P.s, i); out.push({ l: P.type === 'week' ? ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][i] : vns(d), s: d, e: d, unit: 'ngày' }); }
  } else if (P.type === 'month' || (P.type === 'custom' && days <= 93)) {
    let s = P.s;
    while (s <= P.e) { const e = addDays(s, 6) < P.e ? addDays(s, 6) : P.e; out.push({ l: vns(s), s, e, unit: 'tuần' }); s = addDays(e, 1); }
  } else {
    let a = pd(P.s); a.setDate(1);
    while (iso(a) <= P.e) {
      const s = iso(a) < P.s ? P.s : iso(a); const b = new Date(a.getFullYear(), a.getMonth() + 1, 0);
      const e = iso(b) > P.e ? P.e : iso(b); out.push({ l: 'T' + (a.getMonth() + 1), s, e, unit: 'tháng' });
      a = new Date(a.getFullYear(), a.getMonth() + 1, 1);
    }
  }
  return out;
}
