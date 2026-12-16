import { projColor } from '@/components/ui';
import { lines, vn } from '@/lib/dates';
import { ST, type Status } from '@/lib/types';

export interface PortfolioData {
  profile: { full_name: string; position: string; unit: string; bio: string; skills: string; contact: string };
  projects: { name: string; my_role: string; unit: string; status: Status; start_date: string | null; end_date: string | null; description: string; outcomes: string; tags: string; color: string }[];
  stats: { projects: number; projects_done: number; tasks_done: number };
}

const yr = (a: string | null, b: string | null) => { const x = a?.slice(0, 4) || '', y = b?.slice(0, 4) || ''; return x && y && x !== y ? `${x} – ${y}` : x || y; };

export function PortfolioView({ d }: { d: PortfolioData }) {
  const p = d.profile;
  const tags = [...new Set([...String(p.skills || '').split(','), ...d.projects.flatMap((x) => String(x.tags || '').split(','))].map((x) => x.trim()).filter(Boolean))];
  return (
    <article id="pf" style={{ background: '#fffdf7', color: '#1a1408', borderRadius: 20, overflow: 'hidden', maxWidth: 1080, margin: '0 auto', colorScheme: 'light' }}>
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,340px),1fr))' }}>
        <div style={{ background: 'linear-gradient(120deg,#b8871b,#e8c862)', padding: 'clamp(24px,4vw,52px)', display: 'grid', gap: 12, alignContent: 'center' }}>
          <h1 style={{ fontSize: 'clamp(34px,5vw,54px)', color: '#1a1408' }}>{p.full_name || 'Họ và tên'}</h1>
          <div style={{ fontWeight: 700, fontSize: 18 }}>{[p.position, p.unit].filter(Boolean).join(' · ')}</div>
          {p.bio && <p style={{ maxWidth: '56ch' }}>{p.bio}</p>}
          {p.contact && <p style={{ fontWeight: 600 }}>{p.contact}</p>}
        </div>
        <div style={{ background: '#1a1408', color: '#f3d27a', padding: 'clamp(24px,4vw,52px)', display: 'grid', gap: 16, alignContent: 'center' }}>
          {([[d.stats.projects, 'dự án đã tham gia'], [d.stats.projects_done, 'dự án hoàn thành'], [d.stats.tasks_done, 'đầu việc đã hoàn thành']] as [number, string][]).map(([n, l]) => <div key={l}><strong style={{ fontSize: 'clamp(36px,5vw,54px)', fontWeight: 800, lineHeight: 1, display: 'block' }}>{n}</strong>{l}</div>)}
        </div>
      </section>
      <section style={{ padding: 'clamp(22px,4vw,52px)', display: 'grid', gap: 24 }}>
        {tags.length > 0 && <div><h3 style={{ marginBottom: 10 }}>Năng lực và lĩnh vực</h3><div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{tags.map((t) => <span key={t} style={{ border: '2px solid #1a1408', borderRadius: 99, padding: '3px 12px', fontWeight: 600, fontSize: 14 }}>{t}</span>)}</div></div>}
        <h2>Dự án tiêu biểu</h2>
        {d.projects.length ? d.projects.map((x, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,130px) minmax(0,1fr)', gap: 18, borderTop: '2px solid #1a1408', paddingTop: 16, breakInside: 'avoid' }}>
            <div style={{ fontWeight: 800 }}>{yr(x.start_date, x.end_date)}<br /><span style={{ fontWeight: 500, fontSize: 14 }}>{ST[x.status]}</span><div style={{ width: 28, height: 6, borderRadius: 3, background: projColor(x as never), marginTop: 8 }} /></div>
            <div>
              <h3 style={{ fontSize: 20 }}>{x.name}</h3>
              <div style={{ fontWeight: 600, marginTop: 4 }}>{[x.my_role, x.unit].filter(Boolean).join(' · ')}</div>
              {x.description && <p style={{ marginTop: 6 }}>{x.description}</p>}
              {lines(x.outcomes).length > 0 && <ul style={{ margin: '8px 0 0', paddingLeft: '1.2em' }}>{lines(x.outcomes).map((o, j) => <li key={j}>{o}</li>)}</ul>}
              {x.tags && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>{x.tags.split(',').map((t) => t.trim()).filter(Boolean).map((t) => <span key={t} style={{ background: '#fbf3dc', color: '#6b4e00', fontSize: 13, fontWeight: 600, padding: '2px 8px', borderRadius: 6 }}>{t}</span>)}</div>}
              {x.end_date && <p style={{ fontSize: 13, color: '#6b5f45', marginTop: 6 }}>{vn(x.start_date)} → {vn(x.end_date)}</p>}
            </div>
          </div>)) : <p style={{ color: '#6b5f45' }}>Chưa có dự án nào được đưa vào portfolio.</p>}
      </section>
    </article>
  );
}
