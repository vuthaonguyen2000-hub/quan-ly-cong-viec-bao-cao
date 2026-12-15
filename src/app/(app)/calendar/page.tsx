'use client';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useData } from '@/components/data';
import { TaskForm } from '@/components/forms';
import { Chip, projColor } from '@/components/ui';
import { iso, pad, today, vn } from '@/lib/dates';
import { isLate } from '@/lib/report';
import type { Task } from '@/lib/types';

export default function Calendar() {
  const { tasks, projects, session, can } = useData();
  const [m, setM] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [mine, setMine] = useState(false);
  const [open, setOpen] = useState<{ t: Task | null; date?: string } | null>(null);
  const first = new Date(m); first.setDate(1 - ((m.getDay() + 6) % 7));
  const days = Array.from({ length: 42 }, (_, i) => { const d = new Date(first); d.setDate(first.getDate() + i); return iso(d); });
  const pmap = Object.fromEntries(projects.map((p) => [p.id, p]));
  const uid = session?.user.id;
  const ts = tasks.filter((t) => t.due_date && (!mine || t.assignee_id === uid));
  const on = (d: string) => ts.filter((t) => t.due_date === d);
  const ends = (d: string) => projects.filter((p) => p.end_date === d);
  const ym = `${m.getFullYear()}-${pad(m.getMonth() + 1)}`; const t0 = today();
  const monthItems = days.filter((d) => d.startsWith(ym)).map((d) => ({ d, ts: on(d), ps: ends(d) })).filter((x) => x.ts.length || x.ps.length);
  return (
    <>
      <div className="pagehead">
        <div><h1>Lịch tháng {pad(m.getMonth() + 1)}/{m.getFullYear()}</h1><p>Hạn công việc và mốc kết thúc dự án. Bấm vào một ngày để thêm việc có hạn ngày đó.</p></div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="seg"><button type="button" className={!mine ? 'on' : ''} onClick={() => setMine(false)}>Cả nhóm</button><button type="button" className={mine ? 'on' : ''} onClick={() => setMine(true)}>Của tôi</button></div>
          <button type="button" className="iconbtn" aria-label="Tháng trước" onClick={() => setM(new Date(m.getFullYear(), m.getMonth() - 1, 1))}><ChevronLeft /></button>
          <button type="button" className="btn sm ghost" onClick={() => { const d = new Date(); setM(new Date(d.getFullYear(), d.getMonth(), 1)); }}>Hôm nay</button>
          <button type="button" className="iconbtn" aria-label="Tháng sau" onClick={() => setM(new Date(m.getFullYear(), m.getMonth() + 1, 1))}><ChevronRight /></button>
        </div>
      </div>
      <div className="cal">
        {['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'].map((d) => <div key={d} className="dh">{d}</div>)}
        {days.map((d) => (
          <div key={d} className={'dc' + (d.startsWith(ym) ? '' : ' out') + (d === t0 ? ' today' : '')} onClick={(e) => { if (e.target === e.currentTarget && can('member')) setOpen({ t: null, date: d }); }}>
            <span className="dn">{+d.slice(8)}</span>
            {ends(d).map((p) => <span key={p.id} className="ev" style={{ ['--c' as string]: projColor(p), fontWeight: 700 }}>◆ {p.name}</span>)}
            {on(d).slice(0, 4).map((t) => <button type="button" key={t.id} className={'ev' + (t.status === 'done' ? ' done' : '') + (isLate(t) ? ' late' : '')} style={{ ['--c' as string]: projColor(pmap[t.project_id || '']) }} onClick={() => setOpen({ t })} title={t.title}>{t.title}</button>)}
            {on(d).length > 4 && <span className="small mute">+{on(d).length - 4} việc</span>}
          </div>))}
      </div>
      <div className="agenda">
        {monthItems.map(({ d, ts, ps }) => (
          <div key={d} className="card" style={{ padding: 14 }}>
            <b>{vn(d)}{d === t0 ? ' · Hôm nay' : ''}</b>
            <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
              {ps.map((p) => <span key={p.id}><Chip name={'Kết thúc: ' + p.name} color={projColor(p)} /></span>)}
              {ts.map((t) => <button type="button" key={t.id} onClick={() => setOpen({ t })} style={{ textAlign: 'left', background: 'none', border: 0, padding: 0, textDecoration: t.status === 'done' ? 'line-through' : undefined, color: isLate(t) ? 'var(--red)' : undefined }}>{t.title}</button>)}
            </div>
          </div>))}
        {!monthItems.length && <p className="mute">Tháng này chưa có hạn nào.</p>}
        {can('member') && <button type="button" className="btn pri" onClick={() => setOpen({ t: null })}><Plus size={18} />Công việc</button>}
      </div>
      {open && <TaskForm task={open.t} preset={open.date ? { due_date: open.date, start_date: open.date < t0 ? open.date : t0 } : undefined} onClose={() => setOpen(null)} />}
    </>
  );
}
