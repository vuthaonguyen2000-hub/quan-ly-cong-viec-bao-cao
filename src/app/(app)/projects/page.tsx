'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, Pencil, Plus } from 'lucide-react';
import { useData } from '@/components/data';
import { ProjectForm, TaskForm } from '@/components/forms';
import { Bar, DelBtn, Empty, Fold, projColor } from '@/components/ui';
import { Seed } from '@/components/seed';
import { isLate, projectProgress } from '@/lib/report';
import { vn } from '@/lib/dates';
import { ST, type Project } from '@/lib/types';

export default function Projects() {
  const { projects, tasks, names, can, remove, toast } = useData();
  const [edit, setEdit] = useState<Project | null>(null); const [addTo, setAddTo] = useState<string | null>(null);
  const [f, setF] = useState('open'); const [q, setQ] = useState(''); const [add, setAdd] = useState(false);
  const ps = projects.filter((p) => (f === 'all' || (f === 'open' ? p.status !== 'done' : p.status === f)) && (!q || p.name.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => String(b.start_date || '').localeCompare(a.start_date || ''));
  return (
    <>
      <div className="pagehead">
        <div><h1>Dự án</h1><p>Dự án là mục tiêu lớn, có thời hạn và kết quả cuối cùng, gồm nhiều công việc.</p></div>
        {can('member') && <button type="button" className="btn pri" onClick={() => setAdd(true)}><Plus size={18} />Dự án</button>}
      </div>
      {!projects.length ? <Empty title="Chưa có dự án" text="Tạo dự án đầu tiên, hoặc nạp dữ liệu mẫu."><button type="button" className="btn pri" onClick={() => setAdd(true)}>Tạo dự án</button><Seed /></Empty> : <>
        <div className="toolbar">
          <input className="input" type="search" placeholder="Tìm dự án…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm dự án" style={{ flex: '1 1 220px' }} />
          <select className="input" value={f} onChange={(e) => setF(e.target.value)} aria-label="Lọc trạng thái">
            <option value="open">Đang mở</option><option value="all">Tất cả</option>{Object.entries(ST).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
        <div className="pgrid">
          {ps.map((p) => { const v = projectProgress(p, tasks), ts = tasks.filter((t) => t.project_id === p.id), lt = ts.filter((t) => isLate(t)).length; return (
            <div key={p.id} className="pcard" style={{ ['--c' as string]: projColor(p) }}>
              <div style={{ display: 'flex', gap: 14 }}><Fold color={projColor(p)} /><div style={{ display: 'grid', gap: 6 }}>
                <h3><Link href={`/projects/${p.id}`} className="plink">{p.name}</Link></h3>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}><span className={`pill ${p.status}`}>{ST[p.status]}</span>{lt > 0 && <span className="pill late">{lt} trễ</span>}{p.in_portfolio && <span className="pill">Portfolio</span>}</div>
              </div></div>
              <span className="small mute">{[p.code, p.unit, p.owner_id && names[p.owner_id], [p.start_date && vn(p.start_date), p.end_date && vn(p.end_date)].filter(Boolean).join(' → ')].filter(Boolean).join(' · ')}</span>
              <div style={{ display: 'flex', alignItems: 'end', justifyContent: 'space-between' }}><span style={{ fontSize: 28, fontWeight: 800, lineHeight: 1 }}>{v}%</span><span className="small mute">{ts.filter((t) => t.status === 'done').length}/{ts.length} công việc xong</span></div>
              <Bar v={v} c={projColor(p)} />
              <div className="acts">
                <Link href={`/projects/${p.id}`} className="act go">Mở<ArrowRight size={14} /></Link>
                {can('member') && <>
                  <button type="button" className="act ok" onClick={() => setAddTo(p.id)}><Plus size={14} strokeWidth={2.6} />Thêm việc</button>
                  <button type="button" className="act ed" onClick={() => setEdit(p)}><Pencil size={14} />Sửa</button>
                  <DelBtn onDel={() => { remove('projects', p.id); toast(`Đã xóa dự án “${p.name}”`); }} />
                </>}
              </div>
            </div>); })}
          {!ps.length && <p className="mute">Không có dự án phù hợp.</p>}
        </div></>}
      {add && <ProjectForm onClose={() => setAdd(false)} />}
      {edit && <ProjectForm project={edit} onClose={() => setEdit(null)} />}
      {addTo && <TaskForm task={null} preset={{ project_id: addTo }} onClose={() => setAddTo(null)} />}
    </>
  );
}
