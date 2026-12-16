'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Trash2, Search, FlaskConical, AlertOctagon } from 'lucide-react';
import { useData } from '@/components/data';
import { Modal } from '@/components/ui';
import { vn } from '@/lib/dates';
import { configured, sb } from '@/lib/supabase';
import { ST } from '@/lib/types';

type Tab = 'tasks' | 'projects' | 'goals' | 'daily' | 'reports';
const TABS: [Tab, string][] = [['tasks', 'Công việc'], ['projects', 'Dự án'], ['goals', 'Mục tiêu & KPI'], ['daily', 'Nhật ký hằng ngày'], ['reports', 'Báo cáo đã lưu']];
const TEST = /(?<![\p{L}\d])(test|testing|thử|thu nghiem|thử nghiệm|demo|mẫu|sample|abc|xxx|asdf|qwe)(?![\p{L}\d])/iu;
interface Row { id: string; title: string; sub: string; date: string; by: string | null }
const cdate = (x: unknown) => String((x as { created_at?: string }).created_at || '').slice(0, 10);

export default function DataManager() {
  const { projects, tasks, goals, ws, names, session, removeMany, toast, can, role } = useData();
  const uid = session?.user.id;
  const [tab, setTab] = useState<Tab>('tasks');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [onlyTest, setOnlyTest] = useState(false);
  const [onlyMine, setOnlyMine] = useState(false);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [ask, setAsk] = useState<null | 'sel' | 'all'>(null);
  const [typed, setTyped] = useState('');
  const [cascade, setCascade] = useState(true);
  const [busy, setBusy] = useState(false);
  const [extra, setExtra] = useState<{ daily: Row[]; reports: Row[] }>({ daily: [], reports: [] });

  const loadExtra = useCallback(async () => {
    if (!configured || !ws) return;
    const [d, r] = await Promise.all([
      sb().from('daily_entries').select('id, entry_date, raw, summary, user_id, created_at').eq('workspace_id', ws.id).order('entry_date', { ascending: false }).limit(1000),
      sb().from('reports').select('id, title, status, period_start, created_by, created_at').eq('workspace_id', ws.id).order('created_at', { ascending: false }).limit(1000),
    ]);
    setExtra({
      daily: ((d.data || []) as { id: string; entry_date: string; raw: string; summary: { title: string }[]; user_id: string; created_at: string }[]).map((x) => ({ id: x.id, title: `Nhật ký ngày ${vn(x.entry_date)}`, sub: (x.summary || []).map((s) => s.title).join(' · ') || x.raw.slice(0, 120), date: x.created_at.slice(0, 10), by: x.user_id })),
      reports: ((r.data || []) as { id: string; title: string; status: string; period_start: string; created_by: string; created_at: string }[]).map((x) => ({ id: x.id, title: x.title || `Bản nháp kỳ ${vn(x.period_start)}`, sub: x.status === 'final' ? 'Bản chính thức' : 'Bản nháp nhận định', date: x.created_at.slice(0, 10), by: x.created_by })),
    });
  }, [ws]);
  useEffect(() => { loadExtra(); }, [loadExtra]);
  useEffect(() => { setSel(new Set()); }, [tab]);

  const pname = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, p.name])), [projects]);
  const rows: Row[] = useMemo(() => {
    if (tab === 'tasks') return tasks.map((t) => ({ id: t.id, title: t.title, sub: `${(t.project_id && pname[t.project_id]) || 'Việc chung'} · ${ST[t.status]}${t.due_date ? ' · hạn ' + vn(t.due_date) : ''}`, date: cdate(t), by: t.created_by }));
    if (tab === 'projects') return projects.map((p) => ({ id: p.id, title: p.name, sub: `${tasks.filter((t) => t.project_id === p.id).length} công việc · ${ST[p.status]}`, date: cdate(p), by: p.created_by }));
    if (tab === 'goals') return goals.map((g) => ({ id: g.id, title: g.name, sub: `${g.actual}/${g.target} ${g.unit}`, date: cdate(g), by: g.created_by }));
    return extra[tab];
  }, [tab, tasks, projects, goals, extra, pname]);

  const shown = rows.filter((r) => (!q || (r.title + ' ' + r.sub).toLowerCase().includes(q.toLowerCase())) && (!from || r.date >= from) && (!to || r.date <= to)
    && (!onlyTest || TEST.test(r.title + ' ' + r.sub)) && (!onlyMine || r.by === uid));
  const allOn = shown.length > 0 && shown.every((r) => sel.has(r.id));
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const ids = shown.filter((r) => sel.has(r.id)).map((r) => r.id);
  const need = ask === 'all' ? (ws?.name || 'XÓA TẤT CẢ') : ids.length >= 10 ? 'XÓA' : '';

  async function delExtra(table: 'daily_entries' | 'reports', list: string[]) {
    let n = 0;
    for (let i = 0; i < list.length; i += 200) { const { data } = await sb().from(table).delete().in('id', list.slice(i, i + 200)).select('id'); n += (data || []).length; }
    return n;
  }
  async function run() {
    setBusy(true); let done = 0, failed = 0;
    try {
      if (ask === 'all') {
        if (!ws) return;
        const a = await removeMany('tasks', tasks.map((t) => t.id)); const b = await removeMany('goals', goals.map((g) => g.id)); const c = await removeMany('projects', projects.map((p) => p.id));
        const d = await delExtra('daily_entries', extra.daily.map((x) => x.id)); const e = await delExtra('reports', extra.reports.map((x) => x.id));
        done = a.deleted + b.deleted + c.deleted + d + e; failed = a.failed + b.failed + c.failed + (extra.daily.length - d) + (extra.reports.length - e);
      } else if (tab === 'daily' || tab === 'reports') {
        done = await delExtra(tab === 'daily' ? 'daily_entries' : 'reports', ids); failed = ids.length - done;
      } else {
        if (tab === 'projects' && cascade) {
          const set = new Set(ids);
          const a = await removeMany('tasks', tasks.filter((t) => t.project_id && set.has(t.project_id)).map((t) => t.id));
          const b = await removeMany('goals', goals.filter((g) => g.project_id && set.has(g.project_id)).map((g) => g.id));
          done += a.deleted + b.deleted; failed += a.failed + b.failed;
        }
        const r = await removeMany(tab, ids); done += r.deleted; failed += r.failed;
      }
      await loadExtra();
      toast(`Đã xóa vĩnh viễn ${done} mục` + (failed ? `. ${failed} mục không xóa được vì bạn không có quyền (chỉ người tạo hoặc quản lý được xóa).` : ''));
    } finally { setBusy(false); setAsk(null); setTyped(''); setSel(new Set()); }
  }

  const countAll = tasks.length + projects.length + goals.length + extra.daily.length + extra.reports.length;
  return (
    <>
      <div className="pagehead"><div><h1>Quản lý dữ liệu</h1><p>Tìm và xóa vĩnh viễn dữ liệu nhập sai hoặc dữ liệu thử nghiệm. Đã xóa thì không khôi phục được.</p></div></div>

      <div className="seg" role="tablist" style={{ marginBottom: 14 }}>
        {TABS.map(([k, l]) => <button type="button" role="tab" aria-selected={tab === k} key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}<span className="small mute">{k === 'tasks' ? tasks.length : k === 'projects' ? projects.length : k === 'goals' ? goals.length : extra[k].length}</span></button>)}
      </div>

      <div className="toolbar" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        <label style={{ position: 'relative', flex: '1 1 240px' }}><Search size={15} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--mute)' }} /><input className="input" style={{ paddingLeft: 32 }} placeholder="Tìm theo tên, nội dung…" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <label className="small mute" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>Tạo từ<input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="small mute" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>đến<input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <button type="button" className={'btn sm' + (onlyTest ? ' pri' : '')} onClick={() => setOnlyTest((v) => !v)}><FlaskConical size={15} />Chỉ dữ liệu thử nghiệm</button>
        <button type="button" className={'btn sm' + (onlyMine ? ' pri' : '')} onClick={() => setOnlyMine((v) => !v)}>Chỉ do tôi tạo</button>
      </div>

      <section className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="ch" style={{ padding: '12px 18px', borderBottom: '1px solid var(--line)', background: 'var(--card)' }}>
          <label className="check small" style={{ fontWeight: 600 }}><input type="checkbox" checked={allOn} onChange={() => setSel(allOn ? new Set() : new Set(shown.map((r) => r.id)))} />Chọn tất cả {shown.length} mục đang hiện</label>
          <button type="button" className="btn sm danger" disabled={!ids.length || !can('member')} onClick={() => setAsk('sel')}><Trash2 size={15} />Xóa {ids.length || ''} mục đã chọn</button>
        </div>
        {!shown.length ? <p className="mute" style={{ padding: 20 }}>Không có dữ liệu khớp bộ lọc.</p> :
          <ul className="rows" style={{ listStyle: 'none', margin: 0, padding: 0, maxHeight: 560, overflowY: 'auto' }}>
            {shown.map((r) => (
              <li key={r.id} style={{ display: 'grid', gridTemplateColumns: 'auto minmax(0,1fr) auto', gap: 12, alignItems: 'center', padding: '10px 18px' }}>
                <input type="checkbox" className="chk" checked={sel.has(r.id)} onChange={() => toggle(r.id)} aria-label={'Chọn ' + r.title} />
                <span style={{ display: 'grid', gap: 2, minWidth: 0 }}><span style={{ fontWeight: 500 }}>{r.title}{TEST.test(r.title + ' ' + r.sub) && <span className="pill" style={{ marginLeft: 8 }}>Có vẻ là dữ liệu thử</span>}</span><span className="small mute" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.sub}</span></span>
                <span className="small mute" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{r.date ? vn(r.date) : ''}<br />{(r.by && names[r.by]) || ''}</span>
              </li>))}
          </ul>}
      </section>

      {(role === 'owner' || role === 'manager') && (
        <section className="card" style={{ marginTop: 20, borderColor: 'color-mix(in srgb, var(--red) 35%, var(--line))' }}>
          <div className="ch"><h2 style={{ color: 'var(--red)', display: 'flex', gap: 8, alignItems: 'center' }}><AlertOctagon size={18} />Xóa toàn bộ dữ liệu của nhóm</h2></div>
          <p className="small mute" style={{ margin: '0 0 12px' }}>Xóa tất cả {countAll} mục: dự án, công việc, KPI, nhật ký và báo cáo đã lưu của nhóm “{ws?.name}”. Thành viên và cài đặt được giữ lại. Dùng khi muốn bắt đầu lại sau giai đoạn chạy thử.</p>
          <button type="button" className="btn danger" disabled={!countAll} onClick={() => setAsk('all')}><Trash2 size={16} />Xóa toàn bộ dữ liệu…</button>
        </section>)}

      {ask && (
        <Modal title={ask === 'all' ? 'Xóa toàn bộ dữ liệu?' : `Xóa ${ids.length} mục?`} onClose={() => { if (!busy) { setAsk(null); setTyped(''); } }}>
          <div style={{ padding: '10px 22px 22px', display: 'grid', gap: 12 }}>
            <p style={{ margin: 0 }}>{ask === 'all' ? `Toàn bộ ${countAll} mục của nhóm sẽ bị xóa vĩnh viễn.` : `${ids.length} mục trong “${TABS.find((t) => t[0] === tab)?.[1]}” sẽ bị xóa vĩnh viễn.`} <b>Không thể hoàn tác.</b></p>
            {ask === 'sel' && tab === 'projects' && <label className="check small"><input type="checkbox" checked={cascade} onChange={(e) => setCascade(e.target.checked)} />Xóa luôn các công việc và KPI thuộc những dự án này (nếu bỏ chọn, chúng chuyển thành việc chung)</label>}
            {need && <label className="field">Gõ <b>{need}</b> để xác nhận<input value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus /></label>}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="btn" disabled={busy} onClick={() => { setAsk(null); setTyped(''); }}>Hủy</button>
              <button type="button" className="btn danger" style={{ background: 'var(--red)', color: '#fff' }} disabled={busy || (!!need && typed.trim() !== need)} onClick={run}><Trash2 size={15} />{busy ? 'Đang xóa…' : 'Xóa vĩnh viễn'}</button>
            </div>
          </div>
        </Modal>)}
    </>
  );
}
