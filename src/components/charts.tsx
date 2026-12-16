import { accent } from '@/lib/themes';

export function Ring({ pct, size = 96, color, track = 'var(--card)', text = 'var(--ink)' }: { pct: number; size?: number; color?: string; track?: string; text?: string }) {
  const col = color || accent().a; const r = 40, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, pct));
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`${pct}%`}>
      <circle cx="50" cy="50" r={r} fill="none" stroke={track} strokeWidth="9" />
      <circle cx="50" cy="50" r={r} fill="none" stroke={pct > 100 ? '#1f7a4d' : col} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} transform="rotate(-90 50 50)" />
      <text x="50" y="57" textAnchor="middle" fontSize="20" fontWeight="650" fill={text}>{pct}%</text>
    </svg>
  );
}

const RFONT = (formal: boolean) => formal ? 'Times New Roman, serif' : 'SVN-Gilroy, Plus Jakarta Sans, Arial, sans-serif';
export const palette = (formal: boolean) => formal ? ['#111111', '#6b6b6b', '#a8a8a8', '#dddddd'] : [accent().a, '#14161a', '#c8283f', '#d5d9e0'];

export function Donut({ id, data, formal }: { id?: string; data: [string, number][]; formal: boolean }) {
  const C = palette(formal); const tot = data.reduce((s, x) => s + x[1], 0); const r = 62, c = 2 * Math.PI * r; let off = 0;
  return (
    <svg id={id} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 190" width="320" height="190" fontFamily={RFONT(formal)} style={{ width: '100%', height: 'auto' }}>
      <rect width="320" height="190" fill="#fff" />
      {tot ? data.map(([l, n], i) => { if (!n) return null; const len = (n / tot) * c; const el = <circle key={l} cx="90" cy="95" r={r} fill="none" stroke={C[i]} strokeWidth="26" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-off} transform="rotate(-90 90 95)" />; off += len; return el; })
        : <circle cx="90" cy="95" r={r} fill="none" stroke="#eee" strokeWidth="26" />}
      <text x="90" y="98" textAnchor="middle" fontSize="28" fontWeight="800" fill="#111">{tot}</text>
      <text x="90" y="116" textAnchor="middle" fontSize="11" fill="#555">công việc</text>
      {data.map(([l, n], i) => <g key={l}><rect x="182" y={44 + i * 28} width="13" height="13" rx="2" fill={C[i]} /><text x="202" y={55 + i * 28} fontSize="13" fill="#111">{l}: <tspan fontWeight="700">{n}</tspan></text></g>)}
    </svg>
  );
}

export function Bars({ id, data, formal }: { id?: string; data: { l: string; n: number }[]; formal: boolean }) {
  const W = 420, H = 190, top = 22, bottom = 28, n = data.length || 1, bw = (W - 20) / n, mx = Math.max(1, ...data.map((d) => d.n));
  const fill = formal ? '#333' : accent().a;
  return (
    <svg id={id} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H} fontFamily={RFONT(formal)} style={{ width: '100%', height: 'auto' }}>
      <rect width={W} height={H} fill="#fff" />
      <line x1="10" x2={W - 10} y1={H - bottom} y2={H - bottom} stroke="#111" strokeWidth="1.5" />
      {data.map((d, i) => { const h = (d.n / mx) * (H - top - bottom); const x = 10 + i * bw + bw * 0.19; return (
        <g key={i}>
          <rect x={x} y={H - bottom - h} width={bw * 0.62} height={h} rx="2" fill={fill} />
          {d.n > 0 && <text x={x + bw * 0.31} y={H - bottom - h - 5} textAnchor="middle" fontSize="12" fontWeight="700" fill="#111">{d.n}</text>}
          {(n <= 14 || i % 2 === 0) && <text x={x + bw * 0.31} y={H - 9} textAnchor="middle" fontSize="11" fill="#555">{d.l}</text>}
        </g>); })}
    </svg>
  );
}
