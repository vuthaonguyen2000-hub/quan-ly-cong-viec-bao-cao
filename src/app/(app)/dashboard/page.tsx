'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useData } from '@/components/data';
import { TaskForm } from '@/components/forms';
import { Bar, Chip, Empty, projColor } from '@/components/ui';
import { addDays, neighbour, period, today, vn, vns } from '@/lib/dates';
import { goalPct, isLate, projectProgress } from '@/lib/report';
import type { Task } from '@/lib/types';
import { Ring } from '@/components/charts';
import { Seed } from '@/components/seed';

export default function Dashboard() {
  const { tasks, projects, goals, session, profile } = useData();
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
        <div><span className="mute small">Hôm nay {vn(t0)} · {wk.label}</span></div>
        <div className="seg"><button type="button" className={mine ? 'on' : ''} onClick={() => setMine(true)}>Của tôi</button><button type="button" className={!mine ? 'on' : ''} onClick={() => setMine(false)}>Cả nhóm</button></div>
      </div>
      <section className="hero">
        <div className="a">
          <h1 style={{ color: '#f6ecd2' }}>{title}</h1>
          <div className="kpis">
            <div className="kpi"><strong>{w}</strong><span>Xong tuần này</span><em>{d >= 0 ? '+' : '−'}{Math.abs(d)} so với tuần trước</em></div>
            <div className="kpi"><strong>{dn(mo.s, mo.e)}</strong><span>Xong tháng này</span></div>
            <div className="kpi"><strong>{ts.filter((t) => t.status === 'doing').length}</strong><span>Đang thực hiện</span></div>
            <div className="kpi"><strong>{projects.filter((p) => p.status === 'doing').length}</strong><span>Dự án đang chạy</span></div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 24 }}>
            <button type="button" className="btn gold" onClick={() => setEdit(null)}><Plus size={18} />Công việc</button>
            <Link href="/reports" className="btn" style={{ borderColor: '#f6ecd2', color: '#f6ecd2' }}>Lập báo cáo</Link>
          </div>
        </div>
        <div className="b">
          <h2>Cần chú ý</h2>
          {watch.length ? <ul style={{ listStyle: 'none', margin: '14px 0 0', padding: 0, display: 'grid', gap: 10 }}>
            {watch.map((t) => (
              <li key={t.id} onClick={() => setEdit(t)} style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', gap: 10, borderBottom: '1px solid color-mix(in srgb, currentColor 25%, transparent)', paddingBottom: 8 }}>
                <span><b style={{ fontWeight: 600 }}>{t.title}</b><br /><Chip name={pmap[t.project_id || '']?.name || 'Việc chung'} color={projColor(pmap[t.project_id || ''])} /></span>
                <span className="small" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{isLate(t) ? 'Trễ · ' : ''}{vn(t.due_date)}</span>
              </li>))}
          </ul> : <p style={{ marginTop: 12 }}>Không có việc trễ hay sắp đến hạn.</p>}
        </div>
      </section>
      <div className="split">
        <div>
          <h2>Tiến độ dự án</h2>
          {act.map((p) => { const v = projectProgress(p, tasks); return (
            <Link key={p.id} href={`/projects/${p.id}`} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 52px', gap: '4px 12px', padding: '10px 0', borderBottom: '1px solid var(--line)', textDecoration: 'none' }}>
              <span><Chip name={p.name} color={projColor(p)} /> <span className="small mute">{p.end_date ? '· hạn ' + vn(p.end_date) : ''}</span></span>
              <strong style={{ textAlign: 'right' }}>{v}%</strong>
              <div style={{ gridColumn: '1/-1' }}><Bar v={v} c={projColor(p)} /></div>
            </Link>); })}
          {!act.length && <p className="mute" style={{ marginTop: 12 }}>Không có dự án đang mở.</p>}
        </div>
        <div>
          <h2>Việc hoàn thành theo tuần</h2>
          <div className="weeks">{weeks.map((x, i) => <div key={i} className={x.c ? 'cur' : ''}><b>{x.n || ''}</b><i style={{ height: `${(x.n / mx) * 85}%` }} /></div>)}</div>
          <div style={{ display: 'flex', gap: 6, fontSize: 12 }} className="mute">{weeks.map((x, i) => <span key={i} style={{ flex: 1, textAlign: 'center' }}>{i % 3 === 2 || x.c ? x.l : ''}</span>)}</div>
          {yearGoals.length > 0 && <>
            <h2 style={{ marginTop: 32 }}>Chỉ tiêu KPI</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(130px,1fr))', gap: 12, marginTop: 12 }}>
              {yearGoals.map((g) => <Link key={g.id} href="/goals" style={{ textDecoration: 'none', display: 'grid', justifyItems: 'center', gap: 6, textAlign: 'center' }}><Ring pct={goalPct(g)} size={88} /><span className="small">{g.name}</span></Link>)}
            </div></>}
        </div>
      </div>
      {edit !== undefined && <TaskForm task={edit} onClose={() => setEdit(undefined)} />}
    </>
  );
}
