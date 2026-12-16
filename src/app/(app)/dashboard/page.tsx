'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Check, FileText, FolderPlus, PenLine, Plus } from 'lucide-react';
import { useData } from '@/components/data';
import { ProjectForm, TaskForm } from '@/components/forms';
import { Bar, Chip, Empty, projColor } from '@/components/ui';
import { addDays, neighbour, period, today, vn, vns } from '@/lib/dates';
import { goalPct, isLate, projectProgress } from '@/lib/report';
import type { Task } from '@/lib/types';
import { Ring } from '@/components/charts';
import { Seed } from '@/components/seed';

export default function Dashboard() {
  const { tasks, projects, goals, session, profile, save, toast, can } = useData();
  const [newProj, setNewProj] = useState(false);
  const [mine, setMine] = useState(true);
  const [edit, setEdit] = useState<Task | null | undefined>(undefined);
  const uid = session?.user.id;
  const ts = useMemo(() => tasks.filter((t) => !mine || t.assignee_id === uid || (!t.assignee_id && t.created_by === uid)), [tasks, mine, uid]);
  const pmap = Object.fromEntries(projects.map((p) => [p.id, p]));
  const t0 = today(), wk = period('week', t0), pw = neighbour(wk, -1), mo = period('month', t0);
  const dn = (s: string, e: string) => ts.filter((t) => t.status === 'done' && t.done_date && t.done_date >= s && t.done_date <= e).length;
  const late = ts.filter((t) => isLate(t)), soon = ts.filter((t) => t.status !== 'done' && t.status !== 'hold' && t.due_date && t.due_date >= t0 && t.due_date <= addDays(t0, 7));
  const watch = [...late, ...soon].sort((a, b) => a.due_date!.localeCompare(b.due_date!)).slice(0, 7);
  const w = dn(wk.s, wk.e), d = w - dn(pw.s, pw.e);
  const weeks = Array.from({ length: 12 }, (_, i) => { const Q = period('week', addDays(t0, -7 * (11 - i))); return { l: vns(Q.s), n: dn(Q.s, Q.e), c: i === 11 }; });
  const mx = Math.max(1, ...weeks.map((x) => x.n));
  const act = projects.filter((p) => p.status !== 'done').slice(0, 8);
  const yearGoals = goals.filter((g) => (g.end_date || '9') >= t0).slice(0, 4);
  const title = late.length ? `${late.length} việc đang trễ hạn, ${soon.length} việc đến hạn trong 7 ngày` : `Tuần này đã xong ${w} việc, không có việc trễ hạn`;

  if (!tasks.length && !projects.length) return (
    <>
      <div className="pagehead"><div><h1>Xin chào{profile?.full_name ? ', ' + profile.full_name : ''}</h1><p>Bắt đầu bằng một dự án, hoặc nạp dữ liệu mẫu để xem phần mềm hoạt động.</p></div></div>
      <Empty title="Chưa có dữ liệu" text="Dự án là mục tiêu lớn gồm nhiều công việc; công việc là từng đầu việc cụ thể."><Link className="btn pri" href="/projects">Tạo dự án đầu tiên</Link><Seed /></Empty>
    </>
  );

  return (
    <>
      <div className="pagehead noprint">
        <div>
          <span className="eyebrow">{vn(t0)} · {wk.label}</span>
          <h1 style={{ marginTop: 6 }}>Xin chào{profile?.full_name ? ', ' + profile.full_name.trim().split(/\s+/).pop() : ''}</h1>
          <p>{title}.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="seg"><button type="button" className={mine ? 'on' : ''} onClick={() => setMine(true)}>Của tôi</button><button type="button" className={!mine ? 'on' : ''} onClick={() => setMine(false)}>Cả nhóm</button></div>
        </div>
      </div>
      <section className="quick noprint" aria-label="Thao tác nhanh">
        <Link href="/daily" className="qt" style={{ ['--c' as string]: '#ff6fa5' }}><i><PenLine size={20} /></i><span><b>Nhập liệu hôm nay</b><em>Gõ tự do, tự phân loại</em></span></Link>
        {can('member') && <button type="button" className="qt" style={{ ['--c' as string]: '#2fc59a' }} onClick={() => setEdit(null)}><i><Plus size={20} strokeWidth={2.6} /></i><span><b>Thêm công việc</b><em>Một đầu việc mới</em></span></button>}
        {can('member') && <button type="button" className="qt" style={{ ['--c' as string]: '#ff8a65' }} onClick={() => setNewProj(true)}><i><FolderPlus size={20} /></i><span><b>Thêm dự án</b><em>Nhóm nhiều công việc</em></span></button>}
        <Link href="/reports" className="qt" style={{ ['--c' as string]: '#9b7bff' }}><i><FileText size={20} /></i><span><b>Lập báo cáo</b><em>12 mẫu trong kho</em></span></Link>
      </section>
      <section className="stats">
        <div className="stat"><span>Hoàn thành tuần này</span><strong>{w}</strong><em className={d > 0 ? 'up' : d < 0 ? 'down' : ''}>{d >= 0 ? '+' : '−'}{Math.abs(d)} so với tuần trước</em></div>
        <div className="stat"><span>Hoàn thành tháng này</span><strong>{dn(mo.s, mo.e)}</strong><em>{mo.label}</em></div>
        <div className="stat"><span>Đang thực hiện</span><strong>{ts.filter((t) => t.status === 'doing').length}</strong><em className={late.length ? 'down' : ''}>{late.length ? `${late.length} việc trễ hạn` : 'Không có việc trễ'}</em></div>
        <div className="stat"><span>Dự án đang chạy</span><strong>{projects.filter((p) => p.status === 'doing').length}</strong><em>{projects.length} dự án tất cả</em></div>
      </section>
      <div className="split" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="ch"><h2>Tiến độ dự án</h2><Link href="/projects" className="btn ghost sm">Xem tất cả</Link></div>
          <div className="rows">
            {act.map((p) => { const v = projectProgress(p, tasks); return (
              <Link key={p.id} href={`/projects/${p.id}`} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 48px', gap: '8px 12px', padding: '12px 0', textDecoration: 'none' }}>
                <span><Chip name={p.name} color={projColor(p)} /> <span className="small mute">{p.end_date ? '· hạn ' + vn(p.end_date) : ''}</span></span>
                <strong style={{ textAlign: 'right', fontWeight: 600, fontSize: 14 }}>{v}%</strong>
                <div style={{ gridColumn: '1/-1' }}><Bar v={v} c={projColor(p)} /></div>
              </Link>); })}
          </div>
          {!act.length && <p className="mute">Không có dự án đang mở.</p>}
        </div>
        <div className="card">
          <div className="ch"><h2>Cần chú ý</h2>{late.length > 0 && <span className="pill late">{late.length} trễ hạn</span>}</div>
          {watch.length ? <ul className="rows" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {watch.map((t) => (
              <li key={t.id} onClick={() => setEdit(t)} style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', gap: 12, padding: '11px 0' }}>
                <span style={{ display: 'grid', gap: 3 }}><span style={{ fontWeight: 500, fontSize: 14 }}>{t.title}</span><Chip name={pmap[t.project_id || '']?.name || 'Việc chung'} color={projColor(pmap[t.project_id || ''])} /></span>
                <span style={{ display: 'flex', gap: 10, alignItems: 'center', flex: 'none' }}>
                  <span className="small" style={{ textAlign: 'right', whiteSpace: 'nowrap', color: isLate(t) ? 'var(--red)' : 'var(--mute)', fontWeight: 500 }}>{isLate(t) ? 'Trễ · ' : ''}{vn(t.due_date)}</span>
                  {can('member') && <button type="button" className="act ok" title="Đánh dấu xong" onClick={(e) => { e.stopPropagation(); save('tasks', { id: t.id, status: 'done', done_date: t0, progress: 100 }); toast(`Đã hoàn thành “${t.title}”`); }}><Check size={14} strokeWidth={2.6} />Xong</button>}
                </span>
              </li>))}
          </ul> : <p className="mute">Không có việc trễ hay sắp đến hạn trong 7 ngày.</p>}
        </div>
      </div>
      <div className="split">
        <div className="card">
          <div className="ch"><h2>Việc hoàn thành theo tuần</h2><span className="small mute">12 tuần gần nhất</span></div>
          <div className="weeks">{weeks.map((x, i) => <div key={i} className={x.c ? 'cur' : ''}><b style={{ fontWeight: 600 }}>{x.n || ''}</b><i style={{ height: `${(x.n / mx) * 85}%` }} /></div>)}</div>
          <div style={{ display: 'flex', gap: 8, fontSize: 11, marginTop: 6 }} className="mute">{weeks.map((x, i) => <span key={i} style={{ flex: 1, textAlign: 'center' }}>{i % 3 === 2 || x.c ? x.l : ''}</span>)}</div>
        </div>
        <div className="card">
          <div className="ch"><h2>Chỉ tiêu KPI</h2><Link href="/goals" className="btn ghost sm">Chi tiết</Link></div>
          {yearGoals.length ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(120px,1fr))', gap: 16 }}>
            {yearGoals.map((g) => <Link key={g.id} href="/goals" style={{ textDecoration: 'none', display: 'grid', justifyItems: 'center', gap: 8, textAlign: 'center' }}><Ring pct={goalPct(g)} size={84} /><span className="small" style={{ color: 'var(--ink2)' }}>{g.name}</span></Link>)}
          </div> : <p className="mute">Chưa có chỉ tiêu nào.</p>}
        </div>
      </div>
      {edit !== undefined && <TaskForm task={edit} onClose={() => setEdit(undefined)} />}
      {newProj && <ProjectForm onClose={() => setNewProj(false)} />}
    </>
  );
}
