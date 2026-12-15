'use client';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useData } from '@/components/data';
import { GoalForm } from '@/components/forms';
import { Ring } from '@/components/charts';
import { Chip, Empty, projColor } from '@/components/ui';
import { goalPct, goalVerdict } from '@/lib/report';
import { vn } from '@/lib/dates';
import type { Goal } from '@/lib/types';

export default function Goals() {
  const { goals, projects, names, can } = useData();
  const [open, setOpen] = useState<Goal | null | undefined>(undefined);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const years = [...new Set(goals.flatMap((g) => [g.start_date?.slice(0, 4), g.end_date?.slice(0, 4)]).filter(Boolean) as string[]), String(new Date().getFullYear())].sort();
  const gs = goals.filter((g) => year === 'all' || ((g.start_date || '0') <= `${year}-12-31` && (g.end_date || '9') >= `${year}-01-01`));
  const ok = gs.filter((g) => goalPct(g) >= 100).length;
  const avg = gs.length ? Math.round(gs.reduce((s, g) => s + Math.min(goalPct(g), 150), 0) / gs.length) : 0;
  const pmap = Object.fromEntries(projects.map((p) => [p.id, p]));
  return (
    <>
      <div className="pagehead">
        <div><h1>Mục tiêu &amp; KPI</h1><p>Chỉ tiêu có kế hoạch và số thực hiện; tự đưa vào báo cáo của kỳ tương ứng.</p></div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select className="input" value={year} onChange={(e) => setYear(e.target.value)} aria-label="Năm"><option value="all">Mọi năm</option>{[...new Set(years)].map((y) => <option key={y} value={y}>Năm {y}</option>)}</select>
          {can('member') && <button type="button" className="btn pri" onClick={() => setOpen(null)}><Plus size={18} />Chỉ tiêu</button>}
        </div>
      </div>
      {!gs.length ? <Empty title="Chưa có chỉ tiêu" text="Ví dụ: số hồ sơ xử lý, doanh thu, tỷ lệ hài lòng, thời gian xử lý trung bình."><button type="button" className="btn pri" onClick={() => setOpen(null)}>Thêm chỉ tiêu</button></Empty> : <>
        <div className="hero" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)' }}>
          <div className="a"><span style={{ opacity: 0.7 }}>{year === 'all' ? 'Tất cả' : 'Năm ' + year}</span><h1 style={{ color: '#f6ecd2', marginTop: 8 }}>{ok}/{gs.length} chỉ tiêu đã đạt</h1></div>
          <div className="b" style={{ display: 'flex', alignItems: 'center', gap: 20 }}><Ring pct={avg} size={110} color="#8a6500" track="rgba(0,0,0,.08)" text="var(--paleink)" /><span>Mức hoàn thành bình quân<br /><b style={{ fontSize: 22 }}>{avg}%</b></span></div>
        </div>
        <div className="ggrid">
          {gs.map((g) => { const v = goalPct(g), p = g.project_id ? pmap[g.project_id] : null, ver = goalVerdict(g); return (
            <button type="button" key={g.id} className="gcard" onClick={() => setOpen(g)}>
              <Ring pct={v} size={96} />
              <div style={{ display: 'grid', gap: 6 }}>
                <b style={{ fontSize: 17 }}>{g.name}</b>
                <span><b style={{ fontSize: 20 }}>{Number(g.actual).toLocaleString('vi-VN')}</b> <span className="mute">/ {Number(g.target).toLocaleString('vi-VN')} {g.unit}</span></span>
                <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}><span className={'pill ' + (ver === 'Vượt' || ver === 'Đạt' ? 'done' : ver === 'Chưa đạt' ? 'late' : 'doing')}>{ver}</span>{p && <Chip name={p.name} color={projColor(p)} />}</span>
                <span className="small mute">{[g.owner_id && names[g.owner_id], g.end_date && 'đến ' + vn(g.end_date), g.direction === 'down' && 'càng thấp càng tốt'].filter(Boolean).join(' · ')}</span>
              </div>
            </button>); })}
        </div></>}
      {open !== undefined && <GoalForm goal={open} onClose={() => setOpen(undefined)} />}
    </>
  );
}
