'use client';
import { DndContext, PointerSensor, KeyboardSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { Check, Pencil } from 'lucide-react';
import { useData } from './data';
import { Avatar, Bar, Chip, projColor } from './ui';
import { isLate } from '@/lib/report';
import { today, vn } from '@/lib/dates';
import { ST, type Status, type Task } from '@/lib/types';

const COLS: Status[] = ['todo', 'doing', 'hold', 'done'];

function Card({ t, onOpen }: { t: Task; onOpen: (t: Task) => void }) {
  const { projects, names, can, save, toast } = useData();
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: t.id, disabled: !can('member') });
  const p = projects.find((x) => x.id === t.project_id);
  const style = transform ? { transform: `translate(${transform.x}px, ${transform.y}px)`, zIndex: 10, position: 'relative' as const } : undefined;
  return (
    <div ref={setNodeRef} style={style} className={'kcard' + (isDragging ? ' dragging' : '')} {...listeners} {...attributes} onClick={() => onOpen(t)}>
      <Chip name={p?.name || 'Việc chung'} color={projColor(p)} />
      <b style={{ lineHeight: 1.35 }}>{t.title}</b>
      {t.status !== 'done' && <Bar v={t.progress} />}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span className="small" style={{ color: isLate(t) ? 'var(--red)' : 'var(--mute)', fontWeight: isLate(t) ? 700 : 400 }}>{t.status === 'done' ? 'Xong ' + vn(t.done_date) : t.due_date ? (isLate(t) ? 'Trễ · ' : 'Hạn ') + vn(t.due_date) : ''}</span>
        {t.assignee_id && names[t.assignee_id] && <Avatar name={names[t.assignee_id]} />}
      </div>
      {can('member') && <div className="acts" onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
        {t.status !== 'done' && <button type="button" className="act ok" onClick={(e) => { e.stopPropagation(); save('tasks', { id: t.id, status: 'done', done_date: today(), progress: 100 }); toast(`Đã hoàn thành “${t.title}”`); }}><Check size={14} strokeWidth={2.6} />Xong</button>}
        <button type="button" className="act ed" onClick={(e) => { e.stopPropagation(); onOpen(t); }}><Pencil size={14} />Sửa</button>
      </div>}
    </div>
  );
}

function Col({ s, list, onOpen }: { s: Status; list: Task[]; onOpen: (t: Task) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: s });
  const shown = s === 'done' ? list.slice(0, 30) : list;
  return (
    <div ref={setNodeRef} className={'kcol k-' + s + (isOver ? ' over' : '')}>
      <h3>{ST[s]}<span className="pill">{list.length}</span></h3>
      {shown.map((t) => <Card key={t.id} t={t} onOpen={onOpen} />)}
      {list.length > shown.length && <p className="small mute">và {list.length - shown.length} việc khác</p>}
    </div>
  );
}

export function Kanban({ list, onOpen }: { list: Task[]; onOpen: (t: Task) => void }) {
  const { save } = useData();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor));
  function end(e: DragEndEvent) {
    const to = e.over?.id as Status | undefined; const t = list.find((x) => x.id === e.active.id);
    if (!to || !t || t.status === to) return;
    save('tasks', { id: t.id, status: to, done_date: to === 'done' ? today() : null, progress: to === 'done' ? 100 : t.status === 'done' ? 90 : t.progress });
  }
  const by = (s: Status) => list.filter((t) => t.status === s).sort((a, b) => s === 'done' ? String(b.done_date).localeCompare(String(a.done_date)) : String(a.due_date || '9').localeCompare(b.due_date || '9'));
  return (
    <DndContext sensors={sensors} onDragEnd={end}>
      <div className="kanban">{COLS.map((s) => <Col key={s} s={s} list={by(s)} onOpen={onOpen} />)}</div>
    </DndContext>
  );
}
