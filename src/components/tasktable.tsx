'use client';
import Link from 'next/link';
import { Check, Pencil, RotateCcw } from 'lucide-react';
import { useData } from './data';
import { Avatar, Bar, DelBtn, Fold, StatusPill, projColor } from './ui';
import { projectProgress } from '@/lib/report';
import { today, vn } from '@/lib/dates';
import { PR, type Task } from '@/lib/types';

export function TaskTable({ list, grouped, onOpen }: { list: Task[]; grouped: boolean; onOpen: (t: Task) => void }) {
  const { projects, tasks, names, save, remove, toast, can } = useData();
  const sorted = [...list].sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done') || String(a.due_date || '9').localeCompare(b.due_date || '9') || String(b.done_date || '').localeCompare(a.done_date || ''));
  if (!sorted.length) return <p className="mute">Không có công việc phù hợp.</p>;
  const toggle = (t: Task, on: boolean) => {
    const before = { status: t.status, done_date: t.done_date, progress: t.progress };
    save('tasks', { id: t.id, status: on ? 'done' : 'doing', done_date: on ? today() : null, progress: on ? 100 : Math.min(t.progress, 90) });
    toast(on ? `Đã hoàn thành “${t.title}”` : 'Đã mở lại', () => save('tasks', { id: t.id, ...before }));
  };
  const row = (t: Task) => (
    <tr key={t.id} className="clk" onClick={() => onOpen(t)}>
      <td onClick={(e) => e.stopPropagation()}><input type="checkbox" className="chk" disabled={!can('member')} checked={t.status === 'done'} onChange={(e) => toggle(t, e.target.checked)} aria-label="Hoàn thành" /></td>
      <td><b>{t.title}</b>{t.status === 'done' && t.done_date && <><br /><span className="small mute">Xong {vn(t.done_date)}</span></>}</td>
      <td><StatusPill t={t} /></td>
      <td className="small">{t.assignee_id && names[t.assignee_id] ? <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><Avatar name={names[t.assignee_id]} />{names[t.assignee_id]}</span> : <span className="mute">–</span>}</td>
      <td className="small" style={{ whiteSpace: 'nowrap' }}>{PR[t.priority]}</td>
      <td className="small" style={{ whiteSpace: 'nowrap' }}>{vn(t.due_date)}</td>
      <td style={{ minWidth: 90 }}><Bar v={t.status === 'done' ? 100 : t.progress} /></td>
      <td onClick={(e) => e.stopPropagation()}>{can('member') && <div className="acts">
        {t.status === 'done'
          ? <button type="button" className="act ok" onClick={() => toggle(t, false)} title="Mở lại"><RotateCcw size={14} /><span className="lbl">Mở lại</span></button>
          : <button type="button" className="act ok" onClick={() => toggle(t, true)} title="Đánh dấu xong"><Check size={14} strokeWidth={2.6} /><span className="lbl">Xong</span></button>}
        <button type="button" className="act ed" onClick={() => onOpen(t)} title="Sửa"><Pencil size={14} /><span className="lbl">Sửa</span></button>
        <DelBtn onDel={() => { remove('tasks', t.id); toast(`Đã xóa “${t.title}”`); }} />
      </div>}</td>
    </tr>
  );
  let body: React.ReactNode;
  if (!grouped) body = sorted.map(row);
  else {
    const g: Record<string, Task[]> = {};
    sorted.forEach((t) => { const k = projects.some((p) => p.id === t.project_id) ? t.project_id! : ''; (g[k] = g[k] || []).push(t); });
    body = [...projects.map((p) => p.id), ''].filter((k) => g[k]).map((k) => {
      const p = projects.find((x) => x.id === k); const v = p ? projectProgress(p, tasks) : 0;
      return [
        <tr key={'g' + k} className="grp"><td colSpan={8}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            {p && <Fold color={projColor(p)} w={26} h={20} />}
            {p ? <Link href={`/projects/${p.id}`} style={{ fontWeight: 700, textDecoration: 'none' }}>{p.name}</Link> : <b>Việc chung (không thuộc dự án)</b>}
            <span className="small mute">{g[k].length} công việc</span>
            {p && <><div style={{ width: 120 }}><Bar v={v} c={projColor(p)} /></div><span className="small">{v}%</span></>}
          </div></td></tr>,
        ...g[k].map(row),
      ];
    });
  }
  return (
    <div className="scroll"><table className="list stack">
      <thead><tr><th style={{ width: 40 }}>Xong</th><th>Công việc</th><th>Trạng thái</th><th>Người làm</th><th>Ưu tiên</th><th>Hạn</th><th>Tiến độ</th><th style={{ width: 1 }}>Thao tác</th></tr></thead>
      <tbody>{body}</tbody>
    </table></div>
  );
}
