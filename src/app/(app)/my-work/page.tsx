'use client';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useData } from '@/components/data';
import { TaskForm } from '@/components/forms';
import { Chip, Empty, projColor } from '@/components/ui';
import { addDays, today, vn } from '@/lib/dates';
import { PR, type Task } from '@/lib/types';

export default function MyWork() {
  const { tasks, projects, session, save, toast, can } = useData();
  const [edit, setEdit] = useState<Task | null | undefined>(undefined);
  const uid = session?.user.id, t0 = today(), wkEnd = addDays(t0, 7 - ((new Date().getDay() + 6) % 7) - 1);
  const pmap = Object.fromEntries(projects.map((p) => [p.id, p]));
  const mine = tasks.filter((t) => t.status !== 'done' && (t.assignee_id === uid || (!t.assignee_id && t.created_by === uid)))
    .sort((a, b) => String(a.due_date || '9').localeCompare(b.due_date || '9') || (a.priority === 'high' ? -1 : 0) - (b.priority === 'high' ? -1 : 0));
  const doneWeek = tasks.filter((t) => t.status === 'done' && t.done_date && t.done_date >= addDays(t0, -6) && (t.assignee_id === uid || (!t.assignee_id && t.created_by === uid)));
  const groups: [string, string, Task[]][] = [
    ['late', 'Quá hạn', mine.filter((t) => t.due_date && t.due_date < t0 && t.status !== 'hold')],
    ['today', 'Hôm nay', mine.filter((t) => t.due_date === t0)],
    ['week', 'Trong tuần này', mine.filter((t) => t.due_date && t.due_date > t0 && t.due_date <= wkEnd)],
    ['later', 'Sắp tới', mine.filter((t) => t.due_date && t.due_date > wkEnd)],
    ['none', 'Chưa đặt hạn', mine.filter((t) => !t.due_date || (t.status === 'hold' && t.due_date < t0))],
  ];
  const done = (t: Task) => {
    const before = { status: t.status, done_date: t.done_date, progress: t.progress };
    save('tasks', { id: t.id, status: 'done', done_date: t0, progress: 100 });
    toast(`Đã hoàn thành “${t.title}”`, () => save('tasks', { id: t.id, ...before }));
  };
  return (
    <>
      <div className="pagehead">
        <div><span className="eyebrow">Hôm nay {vn(t0)}</span><h1 style={{ marginTop: 6 }}>Việc của tôi</h1><p>Mọi việc đang giao cho bạn, xếp theo thời hạn. Đánh dấu xong ngay tại đây.</p></div>
        {can('member') && <button type="button" className="btn pri" onClick={() => setEdit(null)}><Plus size={17} />Công việc</button>}
      </div>
      <section className="stats">
        <div className="stat"><span>Quá hạn</span><strong style={{ color: groups[0][2].length ? 'var(--red)' : undefined }}>{groups[0][2].length}</strong><em>cần xử lý trước</em></div>
        <div className="stat"><span>Hạn hôm nay</span><strong>{groups[1][2].length}</strong><em>{vn(t0)}</em></div>
        <div className="stat"><span>Hạn trong tuần</span><strong>{groups[2][2].length}</strong><em>đến {vn(wkEnd)}</em></div>
        <div className="stat"><span>Đã xong 7 ngày qua</span><strong>{doneWeek.length}</strong><em className="up">{mine.length} việc còn mở</em></div>
      </section>
      {!mine.length ? <Empty title="Bạn không còn việc nào đang mở" text="Tạo việc mới, hoặc xem việc của cả nhóm ở trang Công việc." /> :
        <div style={{ display: 'grid', gap: 16 }}>
          {groups.filter(([, , l]) => l.length).map(([k, label, list]) => (
            <div key={k} className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="ch" style={{ padding: '14px 20px', borderBottom: '1px solid var(--line)', background: 'var(--card)' }}>
                <h2 style={{ fontSize: 15, color: k === 'late' ? 'var(--red)' : undefined }}>{label}</h2><span className="small mute">{list.length} việc</span>
              </div>
              <ul className="rows" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {list.map((t) => { const p = pmap[t.project_id || '']; return (
                  <li key={t.id} style={{ display: 'grid', gridTemplateColumns: 'auto minmax(0,1fr) auto', gap: 14, alignItems: 'center', padding: '12px 20px', cursor: 'pointer' }} onClick={() => setEdit(t)}>
                    <input type="checkbox" className="chk" disabled={!can('member')} onClick={(e) => e.stopPropagation()} onChange={() => done(t)} aria-label={'Hoàn thành ' + t.title} />
                    <span style={{ display: 'grid', gap: 3 }}>
                      <span style={{ fontWeight: 500 }}>{t.title}{t.priority === 'high' && <span className="pill late" style={{ marginLeft: 8 }}>Ưu tiên {PR.high.toLowerCase()}</span>}</span>
                      <span style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}><Chip name={p?.name || 'Việc chung'} color={projColor(p)} />{t.status === 'hold' && <span className="small mute">Tạm dừng</span>}{t.issue && <span className="small" style={{ color: 'var(--red)' }}>Vướng: {t.issue}</span>}</span>
                    </span>
                    <span className="small" style={{ whiteSpace: 'nowrap', color: k === 'late' ? 'var(--red)' : 'var(--mute)', fontWeight: 500 }}>{t.due_date ? vn(t.due_date) : '–'}</span>
                  </li>); })}
              </ul>
            </div>))}
        </div>}
      {edit !== undefined && <TaskForm task={edit} onClose={() => setEdit(undefined)} />}
    </>
  );
}
