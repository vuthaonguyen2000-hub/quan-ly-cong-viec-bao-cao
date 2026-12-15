'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useData } from '@/components/data';
import { TaskForm } from '@/components/forms';
import { Fold, projColor } from '@/components/ui';
import { daysBetween, iso, today, vn } from '@/lib/dates';
import { projectProgress } from '@/lib/report';
import type { Task } from '@/lib/types';

export default function Timeline() {
  const { projects, tasks } = useData();
  const [months, setMonths] = useState(6); const [off, setOff] = useState(-1); const [showTasks, setShowTasks] = useState(true); const [onlyOpen, setOnlyOpen] = useState(true);
  const [open, setOpen] = useState<Task | null | undefined>(undefined);
  const now = new Date(); const S = new Date(now.getFullYear(), now.getMonth() + off, 1); const E = new Date(S.getFullYear(), S.getMonth() + months, 0);
  const s = iso(S), e = iso(E), span = daysBetween(s, e) + 1;
  const pos = (d: string) => Math.max(0, Math.min(100, (daysBetween(s, d) / span) * 100));
  const ms = Array.from({ length: months }, (_, i) => { const m = new Date(S.getFullYear(), S.getMonth() + i, 1); return { l: `T${m.getMonth() + 1}${m.getMonth() === 0 || i === 0 ? '/' + m.getFullYear() : ''}`, x: pos(iso(m)) }; });
  const t0 = today(), nowX = t0 >= s && t0 <= e ? pos(t0) : null;
  const range = (a?: string | null, b?: string | null) => { const x = a || b, y = b || a; if (!x || !y || y < s || x > e) return null; const l = pos(x < s ? s : x), r = pos(y > e ? e : y) + 100 / span; return { left: l + '%', width: Math.max(r - l, 0.6) + '%' }; };
  const ps = projects.filter((p) => !onlyOpen || p.status !== 'done').sort((a, b) => String(a.start_date || '9').localeCompare(b.start_date || '9'));
  const grid = <>{ms.map((m, i) => <span key={i} className="gline" style={{ left: m.x + '%' }} />)}{nowX !== null && <span className="gnow" style={{ left: nowX + '%' }} />}</>;
  const loose = tasks.filter((t) => !t.project_id && (!onlyOpen || t.status !== 'done'));
  const taskRow = (t: Task, c: string) => { const r = range(t.start_date || t.due_date, t.status === 'done' ? t.done_date || t.due_date : t.due_date); return (
    <div key={t.id} className="grow">
      <div className="gl" style={{ paddingLeft: 30 }}><button type="button" onClick={() => setOpen(t)} style={{ background: 'none', border: 0, padding: 0, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</button></div>
      <div className="gt">{grid}{r && <button type="button" onClick={() => setOpen(t)} className="gbar task" style={{ ...r, ['--c' as string]: c, border: 0 }} title={`${t.title}: ${vn(t.start_date)} → ${vn(t.due_date)}`}><i className="pg" style={{ width: (t.status === 'done' ? 100 : t.progress) + '%' }} /><span>{t.progress || (t.status === 'done' ? 100 : 0)}%</span></button>}</div>
    </div>); };
  return (
    <>
      <div className="pagehead">
        <div><h1>Tiến độ (Gantt)</h1><p>Dòng thời gian của dự án và công việc. Vạch đỏ là hôm nay.</p></div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="seg">{[3, 6, 12].map((n) => <button type="button" key={n} className={months === n ? 'on' : ''} onClick={() => setMonths(n)}>{n} tháng</button>)}</div>
          <button type="button" className="iconbtn" onClick={() => setOff(off - 1)} aria-label="Lùi"><ChevronLeft /></button>
          <button type="button" className="btn sm ghost" onClick={() => setOff(-1)}>Hôm nay</button>
          <button type="button" className="iconbtn" onClick={() => setOff(off + 1)} aria-label="Tiến"><ChevronRight /></button>
        </div>
      </div>
      <div className="toolbar">
        <label className="check"><input type="checkbox" checked={showTasks} onChange={(e) => setShowTasks(e.target.checked)} />Hiện công việc</label>
        <label className="check"><input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} />Chỉ mục chưa xong</label>
        <span className="mute small">{vn(s)} → {vn(e)}</span>
      </div>
      <div className="gantt scroll">
        <div style={{ minWidth: 640 }}>
          <div className="grow hd"><div className="gl">Dự án / công việc</div><div className="gt">{ms.map((m, i) => <span key={i} style={{ position: 'absolute', left: `calc(${m.x}% + 6px)`, top: 10 }}>{m.l}</span>)}</div></div>
          {ps.map((p) => { const c = projColor(p), v = projectProgress(p, tasks); const ts = tasks.filter((t) => t.project_id === p.id && (!onlyOpen || t.status !== 'done'));
            const st = p.start_date || ts.map((t) => t.start_date).filter(Boolean).sort()[0]; const en = p.end_date || ts.map((t) => t.due_date).filter(Boolean).sort().pop(); const r = range(st, en);
            return (<div key={p.id}>
              <div className="grow proj"><div className="gl"><Fold color={c} w={22} h={16} /><Link href={`/projects/${p.id}`} style={{ textDecoration: 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</Link></div>
                <div className="gt">{grid}{r && <div className="gbar" style={{ ...r, ['--c' as string]: c, background: `color-mix(in srgb, ${c} 45%, transparent)` }}><i className="pg" style={{ width: v + '%' }} /><span>{v}%</span></div>}</div></div>
              {showTasks && ts.sort((a, b) => String(a.start_date || '9').localeCompare(b.start_date || '9')).map((t) => taskRow(t, c))}
            </div>); })}
          {showTasks && loose.length > 0 && <><div className="grow proj"><div className="gl">Việc chung</div><div className="gt">{grid}</div></div>{loose.map((t) => taskRow(t, '#9a8f78'))}</>}
          {!ps.length && !loose.length && <p className="mute" style={{ padding: 16 }}>Chưa có dự án hay công việc có ngày tháng.</p>}
        </div>
      </div>
      {open !== undefined && <TaskForm task={open} onClose={() => setOpen(undefined)} />}
    </>
  );
}
