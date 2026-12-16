'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Sparkles, Trash2, Save, Clock, CalendarDays, Lightbulb } from 'lucide-react';
import { useData } from '@/components/data';
import { addDays, today, vn } from '@/lib/dates';
import { KIND, parseDaily, type Item, type Kind } from '@/lib/daily';
import { configured, sb } from '@/lib/supabase';
import type { Goal, Task } from '@/lib/types';

const ORDER: Kind[] = ['done', 'doing', 'plan', 'issue', 'goal', 'note'];
const KCOLOR: Record<Kind, string> = { done: '#2fc59a', doing: '#4fa8f7', plan: '#22b8c4', issue: '#ff5c8a', goal: '#b86bf0', note: '#a3a9c2' };
const KDEEP: Record<Kind, string> = { done: '#13845f', doing: '#1f72c4', plan: '#0f8089', issue: '#d23d63', goal: '#8a3cc4', note: '#5d6480' };
const DEST: Record<Kind, string> = { done: 'Đánh dấu hoàn thành trong Công việc', doing: 'Cập nhật tiến độ trong Công việc', plan: 'Thêm vào việc sắp làm', issue: 'Ghi vướng mắc vào công việc', goal: 'Cộng vào thực đạt của KPI', note: 'Chỉ lưu vào nhật ký' };
const SAMPLE = `- Từ 8h30 làm báo cáo giao ban tuần, xong lúc 11h
- Hôm qua đã xong dự thảo quy chế ký số, gửi phòng Pháp chế góp ý
- Bắt đầu 2/12 chuẩn hóa dữ liệu khách hàng, được 80%
- Xử lý 35 hồ sơ trên hệ thống điện tử
- Vướng: phòng Pháp chế chưa có chứng thư số
- Tuần sau họp với đối tác CRM về cấu hình giai đoạn 1, từ 9h sáng`;
const WEEK = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const wday = (s: string) => WEEK[new Date(s + 'T00:00:00').getDay()];

interface Entry { id: string; entry_date: string; raw: string; summary: { kind: Kind; title: string; start?: string }[]; created_at: string; user_id: string }

export default function Daily() {
  const { projects, tasks, goals, session, save, toast, can, ws, names } = useData();
  const uid = session?.user.id, t0 = today();
  const [day, setDay] = useState(t0);
  const [text, setText] = useState('');
  const [items, setItems] = useState<Item[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<Entry[]>([]);
  const tmap = useMemo(() => Object.fromEntries(tasks.map((t) => [t.id, t])), [tasks]);
  const gmap = useMemo(() => Object.fromEntries(goals.map((g) => [g.id, g])), [goals]);

  const loadLog = useCallback(async () => {
    if (!configured || !ws) return;
    const { data } = await sb().from('daily_entries').select('*').eq('workspace_id', ws.id).order('entry_date', { ascending: false }).order('created_at', { ascending: false }).limit(40);
    setLog((data as Entry[]) || []);
  }, [ws]);
  useEffect(() => { loadLog(); }, [loadLog]);

  const analyse = () => { if (text.trim()) setItems(parseDaily(text, { projects, tasks, goals, today: day, uid })); };
  const patch = (k: string, p: Partial<Item>) => setItems((l) => l && l.map((x) => (x.key === k ? { ...x, ...p } : x)));
  const drop = (k: string) => setItems((l) => l && l.filter((x) => x.key !== k));
  const setDayAll = (d: string) => { setDay(d); setItems(null); };

  const apply = async () => {
    if (!items?.length) return;
    setBusy(true);
    let n = 0;
    for (const it of items) {
      const t = it.taskId ? (tmap[it.taskId] as Task | undefined) : undefined;
      const addH = it.hours ? { hours: Number(t?.hours || 0) + it.hours } : {};
      const when = { start_date: it.startDate, start_time: it.startTime || '' };
      const keepStart = t && t.start_date ? {} : when;
      const base = { title: it.title, project_id: it.projectId || null, assignee_id: uid || null, ...when };
      let r: unknown = true;
      if (it.kind === 'done') r = t ? await save<Task>('tasks', { id: t.id, status: 'done', done_date: it.doneDate, progress: 100, ...addH, ...keepStart, result: [t.result, it.title !== t.title ? it.title : ''].filter(Boolean).join('\n') })
        : await save<Task>('tasks', { ...base, status: 'done', done_date: it.doneDate, due_date: it.doneDate, progress: 100, hours: it.hours || 0, result: it.title });
      else if (it.kind === 'doing') r = t ? await save<Task>('tasks', { id: t.id, status: 'doing', ...(it.progress != null ? { progress: it.progress } : {}), ...addH, ...keepStart })
        : await save<Task>('tasks', { ...base, status: 'doing', progress: it.progress ?? 0, hours: it.hours || 0 });
      else if (it.kind === 'plan') r = t ? await save<Task>('tasks', { id: t.id, next_step: it.title, ...(it.due ? { due_date: it.due } : {}) })
        : await save<Task>('tasks', { ...base, status: 'todo', due_date: it.due || addDays(day, 1) });
      else if (it.kind === 'issue') r = t ? await save<Task>('tasks', { id: t.id, issue: it.detail || it.title })
        : await save<Task>('tasks', { ...base, title: 'Xử lý vướng mắc: ' + it.title.charAt(0).toLowerCase() + it.title.slice(1), status: 'todo', priority: 'high', issue: it.detail || it.title, due_date: addDays(day, 3) });
      else if (it.kind === 'goal' && it.goalId && it.amount != null) { const g = gmap[it.goalId] as Goal; r = await save<Goal>('goals', { id: g.id, actual: Number(g.actual || 0) + it.amount }); }
      if (r) n++;
    }
    if (configured && ws) await sb().from('daily_entries').insert({ workspace_id: ws.id, entry_date: day, raw: text, summary: items.map((i) => ({ kind: i.kind, title: i.title, start: [i.startDate !== day ? vn(i.startDate) : '', i.startTime].filter(Boolean).join(' ') })) });
    setBusy(false); setItems(null); setText(''); loadLog();
    toast(`Đã sắp xếp ${n}/${items.length} mục vào hệ thống`);
  };

  const groups = ORDER.map((k) => [k, (items || []).filter((i) => i.kind === k)] as const).filter(([, l]) => l.length);
  const byDay = log.reduce((a, e) => { (a[e.entry_date] ||= []).push(e); return a; }, {} as Record<string, Entry[]>);

  return (
    <div className="dl">
      <header className="dl-head">
        <div>
          <span className="eyebrow">Nhật ký làm việc</span>
          <h1>Nhập liệu hằng ngày</h1>
          <p>Viết như ghi chú, mỗi ý một dòng. Hệ thống tự nhận ra việc đã xong, đang làm, kế hoạch, vướng mắc, chỉ tiêu và xếp vào đúng chỗ.</p>
        </div>
        <div className="dl-days" role="group" aria-label="Ngày ghi nhật ký">
          <button type="button" className={day === t0 ? 'on' : ''} onClick={() => setDayAll(t0)}>Hôm nay</button>
          <button type="button" className={day === addDays(t0, -1) ? 'on' : ''} onClick={() => setDayAll(addDays(t0, -1))}>Hôm qua</button>
          <label className={day !== t0 && day !== addDays(t0, -1) ? 'on' : ''}><CalendarDays size={15} /><input type="date" value={day} onChange={(e) => setDayAll(e.target.value || t0)} aria-label="Chọn ngày khác" /></label>
        </div>
      </header>

      <section className="dl-composer">
        <div className="dl-ctop">
          <span className="dl-date"><strong>{wday(day)}</strong>, {vn(day)}{day < t0 && <em>Nhập bù cho ngày đã qua</em>}</span>
          <button type="button" className="btn ghost sm" onClick={() => { setText(SAMPLE); setItems(null); }}>Xem ví dụ</button>
        </div>
        <textarea value={text} onChange={(e) => { setText(e.target.value); setItems(null); }} onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) analyse(); }}
          placeholder={'Hôm nay bạn đã làm gì?\n- Từ 8h30 làm báo cáo giao ban, xong lúc 11h\n- Hôm qua đã gửi tờ trình mua sắm\n- Đang làm hồ sơ thầu gói 2, được 60%\n- Vướng: chưa có số liệu của phòng Kế toán'} aria-label="Nội dung nhật ký" />
        <div className="dl-cbar">
          <div className="dl-hints"><Lightbulb size={14} />
            {['Kế hoạch ngày mai:', 'Vướng mắc:', 'từ 8h30', 'hôm qua', '3h', '60%', '20 hồ sơ', 'tuần sau'].map((h) => <span key={h}>{h}</span>)}
          </div>
          <button type="button" className="btn gold" disabled={!text.trim()} onClick={analyse}><Sparkles size={16} />Phân tích và sắp xếp</button>
        </div>
      </section>

      {items && (
        <section className="mb">
          <div className="mb-top">
            <div><h2>Xem trước · {items.length} mục</h2><span className="small mute">Bấm vào ô màu để đổi loại. Sửa nội dung, ngày giờ bắt đầu, dự án trước khi lưu.</span></div>
            <button type="button" className="btn pri" disabled={busy || !items.length || !can('member')} onClick={apply}><Save size={16} />{busy ? 'Đang lưu…' : 'Lưu vào hệ thống'}</button>
          </div>
          {!items.length && <p className="mute" style={{ padding: 20 }}>Không tách được dòng nào. Hãy ghi mỗi ý một dòng.</p>}
          {groups.map(([k, list]) => (
            <div key={k} className="mb-group" style={{ '--k': KCOLOR[k] } as React.CSSProperties}>
              <div className="mb-gtitle"><span>{KIND[k]}</span><em>{list.length} mục · {DEST[k]}</em></div>
              <div className="mb-table">
                <div className="mb-row mb-h"><span>Nội dung</span><span>Loại</span><span>Gắn với</span><span>Bắt đầu</span><span>Chi tiết</span><span /></div>
                {list.map((it) => { const t = tmap[it.taskId]; return (
                  <div key={it.key} className="mb-row">
                    <textarea className="mb-title" rows={1} value={it.title} onChange={(e) => patch(it.key, { title: e.target.value.replace(/\n/g, " ") })} aria-label="Nội dung" />
                    <label className="mb-status" style={{ background: `color-mix(in srgb, ${KCOLOR[it.kind]} 24%, var(--panel))`, color: KDEEP[it.kind] }}>{KIND[it.kind]}
                      <select value={it.kind} onChange={(e) => patch(it.key, { kind: e.target.value as Kind })} aria-label="Loại">{ORDER.map((o) => <option key={o} value={o}>{KIND[o]}</option>)}</select>
                    </label>
                    <div className="mb-cell">
                      {it.kind === 'goal' ? (
                        <select value={it.goalId} onChange={(e) => patch(it.key, { goalId: e.target.value })} aria-label="Chỉ tiêu"><option value="">Chọn chỉ tiêu…</option>{goals.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
                      ) : it.kind === 'note' ? <span className="mute small">Không tạo việc</span> : <>
                        <select value={it.taskId} onChange={(e) => { const nt = tmap[e.target.value]; patch(it.key, { taskId: e.target.value, ...(nt ? { projectId: nt.project_id || '' } : {}) }); }} aria-label="Công việc">
                          <option value="">＋ Tạo việc mới</option>
                          {tasks.filter((x) => x.status !== 'done' || x.id === it.taskId).map((x) => <option key={x.id} value={x.id}>↻ {x.title}</option>)}
                        </select>
                        <select value={it.projectId} disabled={!!t} onChange={(e) => patch(it.key, { projectId: e.target.value })} aria-label="Dự án">
                          <option value="">Việc chung</option>{projects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                        </select>
                      </>}
                    </div>
                    <div className="mb-cell mb-when">
                      <input type="date" value={it.startDate} onChange={(e) => patch(it.key, { startDate: e.target.value || day })} aria-label="Ngày bắt đầu" />
                      <span className="mb-time"><Clock size={13} /><input type="time" value={it.startTime} onChange={(e) => patch(it.key, { startTime: e.target.value })} aria-label="Giờ bắt đầu" /></span>
                    </div>
                    <div className="mb-cell mb-detail">
                      {it.kind === 'done' && <><label>Xong ngày<input type="date" value={it.doneDate} onChange={(e) => patch(it.key, { doneDate: e.target.value || day })} /></label><label>Giờ làm<input type="number" min={0} step={0.25} value={it.hours ?? ''} placeholder="–" onChange={(e) => patch(it.key, { hours: e.target.value === '' ? null : +e.target.value })} /></label></>}
                      {it.kind === 'doing' && <><label>Tiến độ %<input type="number" min={0} max={100} value={it.progress ?? ''} placeholder="–" onChange={(e) => patch(it.key, { progress: e.target.value === '' ? null : Math.min(100, +e.target.value) })} /></label><label>Giờ làm<input type="number" min={0} step={0.25} value={it.hours ?? ''} placeholder="–" onChange={(e) => patch(it.key, { hours: e.target.value === '' ? null : +e.target.value })} /></label></>}
                      {it.kind === 'plan' && <label>Hạn<input type="date" value={it.due || ''} onChange={(e) => patch(it.key, { due: e.target.value || null })} /></label>}
                      {it.kind === 'goal' && <label>Cộng thêm<input type="number" value={it.amount ?? ''} onChange={(e) => patch(it.key, { amount: e.target.value === '' ? null : +e.target.value })} /><em>{gmap[it.goalId]?.unit} · {gmap[it.goalId] ? `${gmap[it.goalId].actual}/${gmap[it.goalId].target}` : ''}</em></label>}
                      {it.kind === 'issue' && <span className="small mute">{t ? 'Ghi vào việc đang có' : 'Tạo việc xử lý, ưu tiên cao'}</span>}
                    </div>
                    <button type="button" className="mb-del" onClick={() => drop(it.key)} aria-label="Bỏ dòng này"><Trash2 size={15} /></button>
                  </div>); })}
              </div>
            </div>))}
        </section>
      )}

      <section className="dl-log">
        <div className="mb-top" style={{ padding: 0, border: 0 }}><h2>Nhật ký đã ghi</h2><span className="small mute">{log.length} lần ghi gần nhất</span></div>
        {!log.length ? <p className="mute small">Chưa có nhật ký nào. Lần lưu đầu tiên sẽ hiện ở đây.</p> :
          <ol className="tl">
            {Object.entries(byDay).map(([d, es]) => (
              <li key={d}>
                <div className="tl-date"><strong>{vn(d).slice(0, 5)}</strong><span>{wday(d)}</span></div>
                <div className="tl-body">
                  {es.map((e) => (
                    <div key={e.id} className="tl-entry">
                      {e.user_id !== uid && <span className="small mute">{names[e.user_id] || ''}</span>}
                      {(e.summary || []).map((s, i) => (
                        <div key={i} className="tl-item"><i style={{ background: KCOLOR[s.kind] }} /><span>{s.title}</span>{s.start && <em><Clock size={12} />{s.start}</em>}<b style={{ color: KDEEP[s.kind] }}>{KIND[s.kind]}</b></div>))}
                    </div>))}
                </div>
              </li>))}
          </ol>}
      </section>
    </div>
  );
}
