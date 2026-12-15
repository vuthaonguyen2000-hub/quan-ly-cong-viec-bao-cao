'use client';
import { useEffect, useState } from 'react';
import { Kanban as KIcon, List, Plus } from 'lucide-react';
import { useData } from '@/components/data';
import { TaskForm } from '@/components/forms';
import { TaskTable } from '@/components/tasktable';
import { Kanban } from '@/components/kanban';
import { Empty } from '@/components/ui';
import { Seed } from '@/components/seed';
import { isLate } from '@/lib/report';
import { ST, type Task } from '@/lib/types';

export default function Tasks() {
  const { tasks, projects, members, session, can } = useData();
  const [view, setView] = useState<'list' | 'board'>('list');
  const [q, setQ] = useState(''); const [p, setP] = useState('all'); const [s, setS] = useState('open'); const [who, setWho] = useState('all');
  const [open, setOpen] = useState<Task | null | undefined>(undefined);
  useEffect(() => { const v = localStorage.getItem('tview'); if (v === 'board') setView('board'); }, []);
  const uid = session?.user.id;
  const list = tasks.filter((t) => (p === 'all' || (p === 'none' ? !t.project_id : t.project_id === p)) &&
    (who === 'all' || (who === 'me' ? t.assignee_id === uid : t.assignee_id === who)) &&
    (view === 'board' || s === 'all' || (s === 'open' ? t.status !== 'done' : s === 'late' ? isLate(t) : t.status === s)) &&
    (!q || (t.title + ' ' + t.result).toLowerCase().includes(q.toLowerCase())));
  const pick = (v: 'list' | 'board') => { setView(v); localStorage.setItem('tview', v); };
  return (
    <>
      <div className="pagehead">
        <div><h1>Công việc</h1><p>Từng đầu việc cụ thể, thuộc một dự án hoặc là việc chung. Kéo thả thẻ ở chế độ bảng để đổi trạng thái.</p></div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <div className="seg"><button type="button" className={view === 'list' ? 'on' : ''} onClick={() => pick('list')}><List size={16} style={{ verticalAlign: -3 }} /> Danh sách</button><button type="button" className={view === 'board' ? 'on' : ''} onClick={() => pick('board')}><KIcon size={16} style={{ verticalAlign: -3 }} /> Bảng Kanban</button></div>
          {can('member') && <button type="button" className="btn pri" onClick={() => setOpen(null)}><Plus size={18} />Công việc</button>}
        </div>
      </div>
      {!tasks.length && !projects.length ? <Empty title="Chưa có công việc" text="Thêm công việc đầu tiên hoặc nạp dữ liệu mẫu."><button type="button" className="btn pri" onClick={() => setOpen(null)}>Thêm công việc</button><Seed /></Empty> : <>
        <div className="toolbar">
          <input className="input" type="search" placeholder="Tìm công việc…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm" style={{ flex: '1 1 220px' }} />
          <select className="input" value={p} onChange={(e) => setP(e.target.value)} aria-label="Dự án"><option value="all">Mọi dự án</option><option value="none">Việc chung</option>{projects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
          <select className="input" value={who} onChange={(e) => setWho(e.target.value)} aria-label="Người làm"><option value="all">Mọi người</option><option value="me">Của tôi</option>{members.filter((m) => m.user_id !== uid).map((m) => <option key={m.user_id} value={m.user_id}>{m.profile?.full_name || m.profile?.email}</option>)}</select>
          {view === 'list' && <select className="input" value={s} onChange={(e) => setS(e.target.value)} aria-label="Trạng thái"><option value="open">Chưa xong</option><option value="all">Tất cả</option><option value="late">Trễ hạn</option>{Object.entries(ST).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>}
        </div>
        {view === 'list' ? <TaskTable list={list} grouped={p === 'all'} onOpen={setOpen} /> : <Kanban list={list} onOpen={setOpen} />}
      </>}
      {open !== undefined && <TaskForm task={open} preset={p !== 'all' && p !== 'none' ? { project_id: p } : undefined} onClose={() => setOpen(undefined)} />}
    </>
  );
}
