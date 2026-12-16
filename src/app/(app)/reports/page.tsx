'use client';
import Link from 'next/link';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AlertTriangle, CalendarRange, ChevronLeft, ChevronRight, Clock, FileDown, FileStack, Flag, Gauge, History, NotebookPen, Presentation, Printer, Save, Scale, Sparkles, Target, UserRound, Users } from 'lucide-react';
import { useData } from '@/components/data';
import { ReportDocument } from '@/components/report-doc';
import { buildReport, KINDS, SECS, type DailyLog, type KindKey, type ReportOptions, type SecKey } from '@/lib/report';
import { addDays, period, PT, shiftAnchor, today, type PeriodType } from '@/lib/dates';
import { sb } from '@/lib/supabase';
import { downloadBlob, reportToDocx } from '@/lib/docx';

const DEF: ReportOptions = { type: 'month', anchor: today(), from: addDays(today(), -13), to: today(), projectId: 'all', userId: 'all', style: 'modern', secs: [...KINDS.periodic.secs] as SecKey[], kind: 'periodic' };
const KICON: Record<KindKey, typeof FileStack> = { periodic: FileStack, exec: Presentation, status: Gauge, variance: Scale, kpi: Target, workload: Users, timesheet: Clock, risk: AlertTriangle, weekly: NotebookPen, plan: CalendarRange, closure: Flag, personal: UserRound };

function Builder() {
  const { tasks, projects, goals, ws, profile, names, members, session, toast, can } = useData();
  const sp = useSearchParams();
  const [o, setO] = useState<ReportOptions>(DEF);
  const [notes, setNotes] = useState<{ id?: string; summary: string; proposals: string }>({ summary: '', proposals: '' });
  const [busy, setBusy] = useState('');
  const [ai, setAi] = useState(false);
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const loaded = useRef(false);

  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem('repopt') || 'null'); if (s) setO((x) => ({ ...x, ...s, anchor: today() })); } catch {}
    const p = sp.get('project'); if (p) setO((x) => ({ ...x, projectId: p }));
    fetch('/api/summary').then((r) => r.ok && r.json()).then((j) => setAi(!!j?.enabled)).catch(() => {});
    loaded.current = true;
  }, [sp]);
  useEffect(() => { if (loaded.current) localStorage.setItem('repopt', JSON.stringify({ type: o.type, style: o.style, secs: o.secs, userId: o.userId, kind: o.kind })); }, [o]);

  const P = period(o.type, o.anchor, o.from, o.to);
  const key = `${o.type}|${P.s}|${o.projectId}|${o.userId}`;
  // load draft notes for this period/scope
  useEffect(() => {
    if (!ws || !session) return; let alive = true;
    (async () => {
      let q = sb().from('reports').select('id, summary, proposals').eq('workspace_id', ws.id).eq('status', 'draft').eq('period_type', o.type).eq('period_start', P.s).eq('created_by', session.user.id);
      q = o.projectId === 'all' ? q.is('scope_project_id', null) : q.eq('scope_project_id', o.projectId);
      q = o.userId === 'all' ? q.is('scope_user_id', null) : q.eq('scope_user_id', o.userId);
      const { data } = await q.limit(1).maybeSingle();
      if (alive) setNotes(data ? { id: data.id, summary: data.summary || '', proposals: data.proposals || '' } : { summary: '', proposals: '' });
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ws, session]);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function editNotes(patch: Partial<typeof notes>) {
    const n = { ...notes, ...patch }; setNotes(n);
    if (!can('member') || !ws) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const row = { summary: n.summary, proposals: n.proposals };
      if (n.id) await sb().from('reports').update(row).eq('id', n.id);
      else {
        const { data } = await sb().from('reports').insert({ ...row, workspace_id: ws.id, period_type: o.type, period_start: P.s, period_end: P.e, scope_project_id: o.projectId === 'all' ? null : o.projectId, scope_user_id: o.userId === 'all' ? null : o.userId, status: 'draft', created_by: session?.user.id }).select('id').single();
        if (data) setNotes((x) => ({ ...x, id: data.id }));
      }
    }, 700);
  }

  useEffect(() => {
    if (!ws || !o.secs.includes('log')) return; let alive = true;
    sb().from('daily_entries').select('entry_date, user_id, summary').eq('workspace_id', ws.id).gte('entry_date', P.s).lte('entry_date', P.e).order('entry_date').then(({ data }) => { if (alive) setLogs((data as DailyLog[]) || []); });
    return () => { alive = false; };
  }, [ws, P.s, P.e, o.secs]);
  const m = useMemo(() => buildReport(o, { tasks, projects, goals, workspace: ws, profile, names, notes, logs }), [o, tasks, projects, goals, ws, profile, names, notes, logs]);
  const pickKind = (k: KindKey) => {
    const extra: Partial<ReportOptions> = k === 'personal' ? { userId: session?.user.id || 'all' } : k === 'closure' && o.projectId === 'all' && projects[0] ? { projectId: projects[0].id, type: 'year' } : k === 'weekly' ? { type: 'week', anchor: today() } : {};
    setO((x) => ({ ...x, kind: k, secs: [...KINDS[k].secs] as SecKey[], ...extra }));
  };
  const kind = (o.kind || 'periodic') as KindKey;
  const fname = (ext: string) => `${m.header.title} - ${m.period.label.replace(/[\/:]/g, '-')}.${ext}`;

  async function docx() { setBusy('docx'); try { downloadBlob(await reportToDocx(m), fname('docx')); } catch (e) { toast('Không tạo được Word: ' + (e as Error).message); } setBusy(''); }
  function pdf() { const t = document.title; document.title = fname('pdf').replace(/\.pdf$/, ''); window.print(); setTimeout(() => { document.title = t; }, 500); }
  async function saveFinal() {
    if (!ws) return; setBusy('save');
    const { error } = await sb().from('reports').insert({ workspace_id: ws.id, period_type: o.type, period_start: P.s, period_end: P.e, scope_project_id: o.projectId === 'all' ? null : o.projectId, scope_user_id: o.userId === 'all' ? null : o.userId, title: `${m.header.title} – ${m.period.label}`, summary: m.summary, proposals: m.proposals, style: o.style, snapshot: m, status: 'final', created_by: session?.user.id });
    setBusy(''); toast(error ? 'Không lưu được: ' + error.message : 'Đã lưu bản chính thức vào Lịch sử báo cáo');
  }
  async function aiWrite() {
    setBusy('ai');
    try {
      const r = await fetch('/api/summary', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: { ...m, summary: '' } }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error || 'lỗi');
      editNotes({ summary: j.text }); toast('Đã viết nhận định, bạn có thể chỉnh sửa');
    } catch (e) { toast('Không viết được: ' + (e as Error).message); }
    setBusy('');
  }
  const set = (p: Partial<ReportOptions>) => setO((x) => ({ ...x, ...p }));

  return (
    <>
      <div className="pagehead">
        <div><h1>Báo cáo</h1><p>Chọn mẫu trong kho báo cáo, chọn kỳ và phạm vi; nội dung tự tổng hợp từ dự án, công việc, KPI và nhật ký.</p></div>
        <Link href="/reports/history" className="btn ghost"><History size={18} />Lịch sử báo cáo</Link>
      </div>
      <section className="lib noprint" aria-label="Kho báo cáo">
        <div className="ch"><h2>Kho báo cáo</h2><span className="small mute">{Object.keys(KINDS).length} mẫu · chọn một mẫu, hệ thống tự dựng cấu trúc</span></div>
        <div className="lib-grid">
          {(Object.keys(KINDS) as KindKey[]).map((k) => { const I = KICON[k]; return (
            <button type="button" key={k} className={'lib-card' + (kind === k ? ' on' : '')} onClick={() => pickKind(k)} aria-pressed={kind === k}>
              <span className="lib-ic"><I size={18} /></span>
              <strong>{KINDS[k].name}</strong>
              <span className="small mute">{KINDS[k].desc}</span>
              <em>{KINDS[k].for}</em>
            </button>); })}
        </div>
      </section>
      <div className="rep">
        <aside className="ctrl noprint">
          <div className="lib-cur"><span className="small mute">Đang lập</span><strong>{KINDS[kind].name}</strong></div>
          {kind === 'closure' && o.projectId === 'all' && <p className="small" style={{ color: 'var(--red)', margin: 0 }}>Báo cáo tổng kết cần chọn một dự án cụ thể ở ô Dự án.</p>}
          <div className="seg" role="group" aria-label="Chu kỳ">{(Object.keys(PT) as PeriodType[]).map((k) => <button type="button" key={k} className={o.type === k ? 'on' : ''} onClick={() => set({ type: k, anchor: today() })}>{PT[k]}</button>)}</div>
          {o.type === 'custom' ? <div className="grid2"><label className="field">Từ ngày<input type="date" value={o.from} onChange={(e) => set({ from: e.target.value })} /></label><label className="field">Đến ngày<input type="date" value={o.to} onChange={(e) => set({ to: e.target.value })} /></label></div>
            : <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><button type="button" className="btn ghost" style={{ padding: 0, width: 44 }} aria-label="Kỳ trước" onClick={() => set({ anchor: shiftAnchor(o.type, P.s, -1) })}><ChevronLeft /></button><strong style={{ flex: 1, textAlign: 'center' }}>{P.label}</strong><button type="button" className="btn ghost" style={{ padding: 0, width: 44 }} aria-label="Kỳ sau" onClick={() => set({ anchor: shiftAnchor(o.type, P.s, 1) })}><ChevronRight /></button></div>}
          <label className="field">Dự án<select value={o.projectId} onChange={(e) => set({ projectId: e.target.value })}><option value="all">Tất cả dự án</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label className="field">Người<select value={o.userId} onChange={(e) => set({ userId: e.target.value })}><option value="all">Cả nhóm</option>{members.map((x) => <option key={x.user_id} value={x.user_id}>{x.profile?.full_name || x.profile?.email}{x.user_id === session?.user.id ? ' (tôi)' : ''}</option>)}</select></label>
          <label className="field">Mẫu trình bày<select value={o.style} onChange={(e) => set({ style: e.target.value as 'formal' | 'modern' })}><option value="modern">Hiện đại (chữ SVN-Gilroy)</option><option value="formal">Hành chính (Times New Roman, theo NĐ 30)</option></select></label>
          <div><b className="small">Các phần trong báo cáo</b>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 10px', marginTop: 6 }}>{(Object.keys(SECS) as SecKey[]).map((k) => <label key={k} className="check small" style={{ fontWeight: 500 }}><input type="checkbox" checked={o.secs.includes(k)} onChange={(e) => set({ secs: e.target.checked ? [...o.secs, k] : o.secs.filter((x) => x !== k) })} />{SECS[k]}</label>)}</div></div>
          <label className="field">Nhận định chung (tự sinh, có thể sửa)<textarea rows={6} value={m.summary} onChange={(e) => editNotes({ summary: e.target.value === m.autoSummary ? '' : e.target.value })} /></label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {ai && <button type="button" className="btn sm gold" disabled={!!busy} onClick={aiWrite}><Sparkles size={16} />{busy === 'ai' ? 'Đang viết…' : 'AI viết nhận định'}</button>}
            {notes.summary && <button type="button" className="btn sm ghost" onClick={() => editNotes({ summary: '' })}>Dùng bản tự sinh</button>}
          </div>
          <label className="field">{kind === 'closure' ? 'Bài học kinh nghiệm, kiến nghị' : 'Đề xuất, kiến nghị'} (mỗi dòng một ý)<textarea rows={3} value={notes.proposals} onChange={(e) => editNotes({ proposals: e.target.value })} placeholder="Ví dụ: Đề nghị bổ sung 01 nhân sự cho dự án CRM" /></label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn pri" onClick={pdf}><Printer size={18} />In / Xuất PDF</button>
            <button type="button" className="btn" disabled={!!busy} onClick={docx}><FileDown size={18} />{busy === 'docx' ? 'Đang tạo…' : 'Xuất Word'}</button>
            {can('member') && <button type="button" className="btn ghost" disabled={!!busy} onClick={saveFinal}><Save size={18} />Lưu bản chính thức</button>}
          </div>
          <p className="small mute">Khi in, chọn “Lưu dưới dạng PDF”, khổ A4. Thông tin đơn vị, người nhận lấy từ <Link href="/settings">Cài đặt</Link>.</p>
        </aside>
        <div className="desk"><ReportDocument m={m} /></div>
      </div>
    </>
  );
}

export default function Reports() { return <Suspense fallback={<p className="mute">Đang tải…</p>}><Builder /></Suspense>; }
