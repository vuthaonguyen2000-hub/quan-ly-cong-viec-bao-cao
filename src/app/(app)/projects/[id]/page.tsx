'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { ChevronLeft, Plus } from 'lucide-react';
import { useData } from '@/components/data';
import { GoalForm, ProjectForm, TaskForm } from '@/components/forms';
import { Bar, Fold, projColor } from '@/components/ui';
import { TaskTable } from '@/components/tasktable';
import { Ring } from '@/components/charts';
import { goalPct, isLate, projectProgress } from '@/lib/report';
import { lines, vn } from '@/lib/dates';
import { PR, ST, type Goal, type Task } from '@/lib/types';

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>(); const router = useRouter();
  const { projects, tasks, goals, names, can } = useData();
  const [edit, setEdit] = useState(false); const [task, setTask] = useState<Task | null | undefined>(undefined); const [goal, setGoal] = useState<Goal | null | undefined>(undefined);
  const p = projects.find((x) => x.id === id);
  if (!p) return <div><Link href="/projects" className="btn ghost sm"><ChevronLeft size={16} />Tất cả dự án</Link><p className="mute" style={{ marginTop: 16 }}>Không tìm thấy dự án.</p></div>;
  const ts = tasks.filter((t) => t.project_id === p.id), v = projectProgress(p, tasks), dn = ts.filter((t) => t.status === 'done').length, lt = ts.filter((t) => isLate(t)).length;
  const gs = goals.filter((g) => g.project_id === p.id);
  const hours = ts.reduce((s, t) => s + (Number(t.hours) || 0), 0);
  const row = (k: string, x?: string | null | false) => x ? <><dt className="mute small">{k}</dt><dd style={{ margin: 0, fontWeight: 600 }}>{x}</dd></> : null;
  return (
    <>
      <Link href="/projects" className="btn ghost sm"><ChevronLeft size={16} />Tất cả dự án</Link>
      <div className="pagehead" style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
          <Fold color={projColor(p)} w={58} h={46} />
          <div><span className="mute small">Dự án{p.code ? ' · ' + p.code : ''}</span><h1>{p.name}</h1>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}><span className={`pill ${p.status}`}>{ST[p.status]}</span>{lt > 0 && <span className="pill late">{lt} công việc trễ</span>}{p.in_portfolio && <span className="pill">Portfolio</span>}</div></div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn" onClick={() => setEdit(true)}>Sửa dự án</button>
          <button type="button" className="btn" onClick={() => router.push(`/reports?project=${p.id}`)}>Báo cáo dự án</button>
          {can('member') && <button type="button" className="btn pri" onClick={() => setTask(null)}><Plus size={18} />Công việc</button>}
        </div>
      </div>
      <div className="split" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.7fr)' }}>
        <div>
          <div className="big">{v}%</div>
          <div style={{ margin: '10px 0 6px' }}><Bar v={v} c={projColor(p)} /></div>
          <p className="small mute">{dn}/{ts.length} công việc đã xong{hours ? ` · ${hours} giờ` : ''}</p>
          <dl style={{ marginTop: 20, display: 'grid', gridTemplateColumns: 'auto minmax(0,1fr)', gap: '8px 16px' }}>
            {row('Đơn vị', p.unit)}{row('Phụ trách', p.owner_id && names[p.owner_id])}{row('Vai trò của tôi', p.my_role)}
            {row('Thời gian', [p.start_date && vn(p.start_date), p.end_date && vn(p.end_date)].filter(Boolean).join(' → '))}{row('Ưu tiên', PR[p.priority])}
          </dl>
          {p.description && <><h3 style={{ marginTop: 22 }}>Mục tiêu</h3><p style={{ marginTop: 6 }}>{p.description}</p></>}
          {lines(p.outcomes).length > 0 && <><h3 style={{ marginTop: 22 }}>Kết quả nổi bật</h3><ul>{lines(p.outcomes).map((x, i) => <li key={i}>{x}</li>)}</ul></>}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 24 }}><h3>Chỉ tiêu KPI của dự án</h3>{can('member') && <button type="button" className="btn sm ghost" onClick={() => setGoal(null)}><Plus size={16} />KPI</button>}</div>
          <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
            {gs.map((g) => <button type="button" key={g.id} onClick={() => setGoal(g)} style={{ display: 'flex', gap: 12, alignItems: 'center', background: 'var(--card)', border: 0, borderRadius: 12, padding: 10, textAlign: 'left' }}><Ring pct={goalPct(g)} size={56} /><span><b>{g.name}</b><br /><span className="small mute">{g.actual} / {g.target} {g.unit}</span></span></button>)}
            {!gs.length && <p className="small mute">Chưa có chỉ tiêu.</p>}
          </div>
        </div>
        <div><h2 style={{ marginBottom: 12 }}>Công việc của dự án</h2><TaskTable list={ts} grouped={false} onOpen={setTask} /></div>
      </div>
      {edit && <ProjectForm project={p} onClose={() => setEdit(false)} />}
      {task !== undefined && <TaskForm task={task} preset={{ project_id: p.id }} onClose={() => setTask(undefined)} />}
      {goal !== undefined && <GoalForm goal={goal} preset={{ project_id: p.id }} onClose={() => setGoal(undefined)} />}
    </>
  );
}
