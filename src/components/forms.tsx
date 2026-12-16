'use client';
import { draftFromText, type ProjectDraft } from '@/lib/normalize';
import { useState } from 'react';
import { useData } from './data';
import { Modal } from './ui';
import { PCOLORS, PR, ST, type Goal, type Priority, type Project, type Status, type Task } from '@/lib/types';
import { today } from '@/lib/dates';
import { projectProgress } from '@/lib/report';

const opts = (o: Record<string, string>) => Object.entries(o).map(([k, l]) => <option key={k} value={k}>{l}</option>);

export function TaskForm({ task, preset, onClose }: { task?: Task | null; preset?: Partial<Task>; onClose: () => void }) {
  const { projects, members, save, remove, toast, session, can } = useData();
  const isNew = !task;
  const [f, setF] = useState<Partial<Task>>(task || {
    title: '', status: 'todo', priority: 'mid', start_date: today(), progress: 0, hours: 0,
    project_id: null, assignee_id: session?.user.id || null, ...preset,
  });
  const set = (k: keyof Task, v: unknown) => setF((x) => {
    const n = { ...x, [k]: v } as Partial<Task>;
    if (k === 'status' && v === 'done') { n.progress = 100; if (!n.done_date) n.done_date = today(); }
    if (k === 'status' && v !== 'done') n.done_date = null;
    return n;
  });
  const ro = !can('member');
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const row = { ...f, title: (f.title || '').trim(), project_id: f.project_id || null, assignee_id: f.assignee_id || null,
      start_date: f.start_date || null, due_date: f.due_date || null, done_date: f.status === 'done' ? f.done_date || today() : null,
      hours: Number(f.hours) || 0, progress: Number(f.progress) || 0 };
    if (!row.title) return;
    const r = await save<Task>('tasks', row); if (r) { toast(isNew ? 'Đã thêm công việc' : 'Đã lưu'); onClose(); }
  }
  return (
    <Modal title={isNew ? 'Thêm công việc' : 'Công việc'} onClose={onClose}>
      <form onSubmit={submit}>
        <fieldset disabled={ro} style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 14 }}>
          <label className="field">Tên công việc<input required autoFocus value={f.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Ví dụ: Hoàn thiện đặc tả phân hệ phê duyệt" /></label>
          <div className="grid2">
            <label className="field">Thuộc dự án<select value={f.project_id || ''} onChange={(e) => set('project_id', e.target.value)}><option value="">Việc chung (không thuộc dự án)</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <label className="field">Người thực hiện<select value={f.assignee_id || ''} onChange={(e) => set('assignee_id', e.target.value)}><option value="">Chưa giao</option>{members.map((m) => <option key={m.user_id} value={m.user_id}>{m.profile?.full_name || m.profile?.email}</option>)}</select></label>
            <label className="field">Trạng thái<select value={f.status} onChange={(e) => set('status', e.target.value as Status)}>{opts(ST)}</select></label>
            <label className="field">Ưu tiên<select value={f.priority} onChange={(e) => set('priority', e.target.value as Priority)}>{opts(PR)}</select></label>
            <label className="field">Ngày bắt đầu<input type="date" value={f.start_date || ''} onChange={(e) => set('start_date', e.target.value)} /></label>
            <label className="field">Hạn hoàn thành<input type="date" value={f.due_date || ''} onChange={(e) => set('due_date', e.target.value)} /></label>
            <label className="field">Tiến độ: {f.progress || 0}%<input type="range" min={0} max={100} step={5} value={f.progress || 0} onChange={(e) => set('progress', +e.target.value)} style={{ padding: 0, border: 0 }} /></label>
            <label className="field">Số giờ đã làm<input type="number" min={0} step={0.5} value={f.hours ?? 0} onChange={(e) => set('hours', e.target.value)} /></label>
            {f.status === 'done' && <label className="field">Ngày hoàn thành<input type="date" value={f.done_date || ''} onChange={(e) => set('done_date', e.target.value)} /></label>}
          </div>
          <label className="field">Kết quả đạt được<textarea value={f.result || ''} onChange={(e) => set('result', e.target.value)} placeholder="Sản phẩm, số liệu, tác động cụ thể (sẽ đưa vào báo cáo)" /></label>
          <label className="field">Khó khăn, vướng mắc<textarea rows={2} value={f.issue || ''} onChange={(e) => set('issue', e.target.value)} /></label>
          <label className="field">Bước tiếp theo / kế hoạch kỳ tới<textarea rows={2} value={f.next_step || ''} onChange={(e) => set('next_step', e.target.value)} /></label>
        </fieldset>
        <div className="mf">
          {!isNew && !ro && <button type="button" className="btn danger" style={{ marginRight: 'auto' }} onClick={() => { const c = task!; remove('tasks', c.id); onClose(); toast('Đã xóa công việc', () => { const { id: _id, ...rest } = c; void _id; save('tasks', rest); }); }}>Xóa</button>}
          <button type="button" className="btn ghost" onClick={onClose}>{ro ? 'Đóng' : 'Hủy'}</button>
          {!ro && <button className="btn pri" type="submit">Lưu</button>}
        </div>
      </form>
    </Modal>
  );
}

export function ProjectForm({ project, onClose, onSaved }: { project?: Project | null; onClose: () => void; onSaved?: (p: Project) => void }) {
  const { projects, tasks, members, save, remove, toast, session, can } = useData();
  const isNew = !project;
  const [f, setF] = useState<Partial<Project>>(project || {
    name: '', status: 'doing', priority: 'mid', start_date: today(), progress: 0, in_portfolio: false,
    owner_id: session?.user.id || null, color: PCOLORS[projects.length % PCOLORS.length],
  });
  const set = (k: keyof Project, v: unknown) => setF((x) => ({ ...x, [k]: v }));
  const nTasks = project ? tasks.filter((t) => t.project_id === project.id).length : 0;
  const ro = !can('member');
  const [quick, setQuick] = useState(''); const [busy, setBusy] = useState(false); const [note, setNote] = useState('');
  async function autofill() {
    if (!quick.trim()) return;
    setBusy(true); setNote('');
    let d: ProjectDraft = draftFromText(quick), how = 'Đã tự phân loại và chuẩn hóa văn phong. Bạn xem lại trước khi lưu.';
    try {
      const r = await fetch('/api/project-ai', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: quick }) });
      if (r.ok) { const j = await r.json(); if (j.draft) { d = { ...d, ...j.draft }; how = 'AI đã viết lại theo văn phong hành chính và phân loại. Bạn xem lại trước khi lưu.'; } }
    } catch { /* dùng bản tự xử lý */ }
    const tags = [...new Set([d.category, ...String(d.tags || '').split(',').map((x) => x.trim())].filter(Boolean))].join(', ');
    setF((x) => ({ ...x, name: d.name || x.name, description: d.description || x.description, outcomes: d.outcomes || x.outcomes, unit: d.unit || x.unit, code: d.code || x.code,
      start_date: d.start_date || x.start_date, end_date: d.end_date || x.end_date, priority: d.priority || x.priority, status: isNew ? d.status || x.status : x.status, tags }));
    setNote(how + ' Lĩnh vực: ' + d.category + '.'); setBusy(false);
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const row = { ...f, name: (f.name || '').trim(), start_date: f.start_date || null, end_date: f.end_date || null, owner_id: f.owner_id || null, progress: Number(f.progress) || 0 };
    if (!row.name) return;
    const r = await save<Project>('projects', row);
    if (r) { toast(isNew ? 'Đã thêm dự án' : 'Đã lưu'); onSaved?.(r); onClose(); }
  }
  return (
    <Modal title={isNew ? 'Thêm dự án' : 'Sửa dự án'} onClose={onClose}>
      <form onSubmit={submit}>
        <fieldset disabled={ro} style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 14 }}>
          {!ro && <div style={{ display: 'grid', gap: 8, background: 'var(--pale)', border: '1px solid color-mix(in srgb, var(--gold) 25%, transparent)', borderRadius: 10, padding: 14 }}>
            <label className="field">Nhập nhanh bằng lời (tùy ý, không cần đúng mẫu)
              <textarea rows={3} autoFocus={isNew} value={quick} onChange={(e) => setQuick(e.target.value)} placeholder={'Ví dụ: làm app ký số cho p. pháp chế, gấp, từ 1/1 đến 30/6/2027, mục tiêu giảm 40% thời gian duyệt hồ sơ'} /></label>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="btn sm gold" disabled={busy || !quick.trim()} onClick={autofill}>{busy ? 'Đang xử lý…' : 'Tự điền và chuẩn hóa'}</button>
              <span className="small" style={{ color: 'var(--paleink)' }}>{note || 'Tự phân loại lĩnh vực, tách ngày, mức ưu tiên và viết lại theo văn phong hành chính.'}</span>
            </div>
          </div>}
          <label className="field">Tên dự án / nhiệm vụ<input required value={f.name || ''} onChange={(e) => set('name', e.target.value)} /></label>
          <div className="grid2">
            <label className="field">Mã dự án<input value={f.code || ''} onChange={(e) => set('code', e.target.value)} placeholder="DA-2026-01" /></label>
            <label className="field">Đơn vị / đối tác<input value={f.unit || ''} onChange={(e) => set('unit', e.target.value)} /></label>
            <label className="field">Phụ trách<select value={f.owner_id || ''} onChange={(e) => set('owner_id', e.target.value)}><option value="">Chưa giao</option>{members.map((m) => <option key={m.user_id} value={m.user_id}>{m.profile?.full_name || m.profile?.email}</option>)}</select></label>
            <label className="field">Vai trò của tôi<input value={f.my_role || ''} onChange={(e) => set('my_role', e.target.value)} placeholder="Chủ trì, Điều phối, Thành viên…" /></label>
            <label className="field">Trạng thái<select value={f.status} onChange={(e) => set('status', e.target.value)}>{opts(ST)}</select></label>
            <label className="field">Ưu tiên<select value={f.priority} onChange={(e) => set('priority', e.target.value)}>{opts(PR)}</select></label>
            <label className="field">Bắt đầu<input type="date" value={f.start_date || ''} onChange={(e) => set('start_date', e.target.value)} /></label>
            <label className="field">Kết thúc dự kiến<input type="date" value={f.end_date || ''} onChange={(e) => set('end_date', e.target.value)} /></label>
          </div>
          {nTasks ? <p className="small mute">Tiến độ tự tính từ {nTasks} công việc: <b>{projectProgress(project!, tasks)}%</b></p>
            : <label className="field">Tiến độ (khi chưa có công việc con): {f.progress || 0}%<input type="range" min={0} max={100} step={5} value={f.progress || 0} onChange={(e) => set('progress', +e.target.value)} style={{ padding: 0, border: 0 }} /></label>}
          <div className="field">Màu nhận diện<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{PCOLORS.map((c) => (
            <button type="button" key={c} onClick={() => set('color', c)} aria-label={'Màu ' + c} style={{ width: 34, height: 34, borderRadius: 8, background: c, border: f.color === c ? '3px solid var(--ink)' : '3px solid transparent' }} />))}</div></div>
          <label className="field">Mô tả, mục tiêu<textarea rows={2} value={f.description || ''} onChange={(e) => set('description', e.target.value)} /></label>
          <label className="field">Kết quả, thành tựu nổi bật (mỗi dòng một ý)<textarea rows={3} value={f.outcomes || ''} onChange={(e) => set('outcomes', e.target.value)} placeholder="Giảm 40% thời gian phê duyệt hồ sơ" /></label>
          <label className="field">Lĩnh vực, từ khóa (cách nhau dấu phẩy)<input value={f.tags || ''} onChange={(e) => set('tags', e.target.value)} /></label>
          <label className="check"><input type="checkbox" checked={!!f.in_portfolio} onChange={(e) => set('in_portfolio', e.target.checked)} />Đưa vào portfolio</label>
        </fieldset>
        <div className="mf">
          {!isNew && can('manager') && <button type="button" className="btn danger" style={{ marginRight: 'auto' }} onClick={() => { remove('projects', project!.id); onClose(); toast('Đã xóa dự án (các công việc chuyển sang Việc chung)'); }}>Xóa</button>}
          <button type="button" className="btn ghost" onClick={onClose}>{ro ? 'Đóng' : 'Hủy'}</button>
          {!ro && <button className="btn pri" type="submit">Lưu</button>}
        </div>
      </form>
    </Modal>
  );
}

export function GoalForm({ goal, preset, onClose }: { goal?: Goal | null; preset?: Partial<Goal>; onClose: () => void }) {
  const { projects, members, save, remove, toast, session, can } = useData();
  const isNew = !goal; const y = new Date().getFullYear();
  const [f, setF] = useState<Partial<Goal>>(goal || { name: '', unit: '', target: 0, actual: 0, direction: 'up', start_date: `${y}-01-01`, end_date: `${y}-12-31`, owner_id: session?.user.id || null, project_id: null, ...preset });
  const set = (k: keyof Goal, v: unknown) => setF((x) => ({ ...x, [k]: v }));
  const ro = !can('member');
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const row = { ...f, name: (f.name || '').trim(), target: Number(f.target) || 0, actual: Number(f.actual) || 0, project_id: f.project_id || null, owner_id: f.owner_id || null, start_date: f.start_date || null, end_date: f.end_date || null };
    if (!row.name) return;
    const r = await save<Goal>('goals', row); if (r) { toast(isNew ? 'Đã thêm chỉ tiêu' : 'Đã lưu'); onClose(); }
  }
  return (
    <Modal title={isNew ? 'Thêm chỉ tiêu KPI' : 'Chỉ tiêu KPI'} onClose={onClose}>
      <form onSubmit={submit}>
        <fieldset disabled={ro} style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 14 }}>
          <label className="field">Tên chỉ tiêu<input required autoFocus value={f.name || ''} onChange={(e) => set('name', e.target.value)} placeholder="Số hồ sơ được số hóa" /></label>
          <div className="grid3">
            <label className="field">Kế hoạch<input type="number" step="any" value={f.target ?? 0} onChange={(e) => set('target', e.target.value)} /></label>
            <label className="field">Thực hiện<input type="number" step="any" value={f.actual ?? 0} onChange={(e) => set('actual', e.target.value)} /></label>
            <label className="field">Đơn vị tính<input value={f.unit || ''} onChange={(e) => set('unit', e.target.value)} placeholder="hồ sơ, %, triệu đồng" /></label>
          </div>
          <div className="grid2">
            <label className="field">Cách đánh giá<select value={f.direction} onChange={(e) => set('direction', e.target.value)}><option value="up">Càng cao càng tốt</option><option value="down">Càng thấp càng tốt</option></select></label>
            <label className="field">Thuộc dự án<select value={f.project_id || ''} onChange={(e) => set('project_id', e.target.value)}><option value="">Chỉ tiêu chung</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <label className="field">Người phụ trách<select value={f.owner_id || ''} onChange={(e) => set('owner_id', e.target.value)}><option value="">Chung</option>{members.map((m) => <option key={m.user_id} value={m.user_id}>{m.profile?.full_name || m.profile?.email}</option>)}</select></label>
            <div />
            <label className="field">Từ ngày<input type="date" value={f.start_date || ''} onChange={(e) => set('start_date', e.target.value)} /></label>
            <label className="field">Đến ngày<input type="date" value={f.end_date || ''} onChange={(e) => set('end_date', e.target.value)} /></label>
          </div>
          <label className="field">Ghi chú<textarea rows={2} value={f.note || ''} onChange={(e) => set('note', e.target.value)} /></label>
        </fieldset>
        <div className="mf">
          {!isNew && !ro && <button type="button" className="btn danger" style={{ marginRight: 'auto' }} onClick={() => { remove('goals', goal!.id); onClose(); toast('Đã xóa chỉ tiêu'); }}>Xóa</button>}
          <button type="button" className="btn ghost" onClick={onClose}>{ro ? 'Đóng' : 'Hủy'}</button>
          {!ro && <button className="btn pri" type="submit">Lưu</button>}
        </div>
      </form>
    </Modal>
  );
}
