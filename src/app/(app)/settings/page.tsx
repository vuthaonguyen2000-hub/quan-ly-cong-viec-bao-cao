'use client';
import { ThemePicker } from '@/components/theme';
import { useEffect, useState } from 'react';
import { Mail, Trash2 } from 'lucide-react';
import { useData } from '@/components/data';
import { Avatar } from '@/components/ui';
import { sb } from '@/lib/supabase';
import { ROLE, type Profile, type Role, type Schedule } from '@/lib/types';
import { PT, type PeriodType } from '@/lib/dates';

function Section({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) {
  return <section className="card" style={{ display: 'grid', gap: 14 }}><div><h2 style={{ fontSize: 22 }}>{title}</h2>{text && <p className="mute small" style={{ marginTop: 4 }}>{text}</p>}</div>{children}</section>;
}

export default function Settings() {
  const { profile, saveProfile, ws, saveWs, can, members, invites, reloadTeam, session, toast, createWs, role } = useData();
  const [p, setP] = useState<Partial<Profile>>(profile || {});
  const [w, setW] = useState({ name: ws?.name || '', report_title: ws?.report_title || '', recipient: ws?.recipient || '' });
  const [inv, setInv] = useState({ email: '', role: 'member' as Role });
  const [sch, setSch] = useState<Schedule[]>([]);
  const [newWs, setNewWs] = useState(''); const [pw, setPw] = useState('');
  useEffect(() => { if (profile) setP(profile); }, [profile]);
  useEffect(() => { if (ws) setW({ name: ws.name, report_title: ws.report_title, recipient: ws.recipient }); }, [ws]);
  useEffect(() => {
    if (!ws || !session) return;
    sb().from('report_schedules').select('*').eq('workspace_id', ws.id).eq('user_id', session.user.id).then(({ data }) => setSch((data || []) as Schedule[]));
  }, [ws, session]);

  const f = (k: keyof Profile, label: string, ph = '', area = false) => (
    <label className="field">{label}{area
      ? <textarea value={String(p[k] ?? '')} placeholder={ph} onChange={(e) => setP({ ...p, [k]: e.target.value })} />
      : <input value={String(p[k] ?? '')} placeholder={ph} onChange={(e) => setP({ ...p, [k]: e.target.value })} />}</label>
  );

  async function invite(e: React.FormEvent) {
    e.preventDefault(); if (!ws) return;
    const { error } = await sb().from('workspace_invites').insert({ workspace_id: ws.id, email: inv.email.trim().toLowerCase(), role: inv.role, invited_by: session?.user.id });
    if (error) toast(error.message.includes('duplicate') ? 'Email này đã được mời' : 'Không mời được: ' + error.message);
    else { toast('Đã thêm lời mời. Gửi link ứng dụng cho người đó để tạo tài khoản bằng email này.'); setInv({ email: '', role: 'member' }); reloadTeam(); }
  }
  async function setRole(uid: string, r: Role) { const { error } = await sb().from('workspace_members').update({ role: r }).eq('workspace_id', ws!.id).eq('user_id', uid); if (error) toast(error.message); reloadTeam(); }
  async function kick(uid: string) { const { error } = await sb().from('workspace_members').delete().eq('workspace_id', ws!.id).eq('user_id', uid); if (error) toast(error.message); reloadTeam(); }
  async function unInvite(id: string) { await sb().from('workspace_invites').delete().eq('id', id); reloadTeam(); }
  async function toggleSchedule(type: PeriodType, on: boolean) {
    if (!ws || !session) return;
    const cur = sch.find((s) => s.period_type === type);
    if (cur) { const { data } = await sb().from('report_schedules').update({ enabled: on }).eq('id', cur.id).select().single(); if (data) setSch(sch.map((s) => (s.id === cur.id ? (data as Schedule) : s))); }
    else if (on) { const { data, error } = await sb().from('report_schedules').insert({ workspace_id: ws.id, user_id: session.user.id, period_type: type, scope: 'mine', email: session.user.email || '' }).select().single(); if (error) toast(error.message); if (data) setSch([...sch, data as Schedule]); }
  }
  async function updSchedule(id: string, patch: Partial<Schedule>) { const { data } = await sb().from('report_schedules').update(patch).eq('id', id).select().single(); if (data) setSch(sch.map((s) => (s.id === id ? (data as Schedule) : s))); }

  return (
    <>
      <div className="pagehead"><div><h1>Cài đặt &amp; nhóm</h1><p>Hồ sơ cá nhân, thông tin in trên báo cáo, thành viên và báo cáo tự động.</p></div></div>
      <ThemePicker />
      <div style={{ display: 'grid', gap: 20, maxWidth: 900 }}>
        <Section title="Hồ sơ cá nhân" text="Dùng cho phần đầu báo cáo, chữ ký và trang portfolio.">
          <div className="grid2">
            {f('full_name', 'Họ và tên')}{f('position', 'Chức danh', 'Chuyên viên phân tích')}
            {f('unit', 'Đơn vị công tác', 'Phòng Kế hoạch – Đầu tư')}{f('parent_unit', 'Cơ quan chủ quản', 'Công ty Cổ phần ABC')}
            {f('place', 'Địa danh ghi ngày', 'Hà Nội')}{f('contact', 'Liên hệ (portfolio)', 'email · số điện thoại')}
          </div>
          {f('bio', 'Giới thiệu ngắn (portfolio)', '2–3 câu về kinh nghiệm và thế mạnh', true)}
          {f('skills', 'Năng lực, lĩnh vực (cách nhau dấu phẩy)', 'Quản lý dự án, Phân tích dữ liệu')}
          <div><button type="button" className="btn pri" onClick={() => { const { full_name, position, unit, parent_unit, place, contact, bio, skills } = p; saveProfile({ full_name, position, unit, parent_unit, place, contact, bio, skills }); }}>Lưu hồ sơ</button></div>
        </Section>

        <Section title="Không gian làm việc" text="Tên nhóm và thông tin mặc định trên mọi báo cáo.">
          <fieldset disabled={!can('manager')} style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 12 }}>
            <div className="grid3">
              <label className="field">Tên không gian<input value={w.name} onChange={(e) => setW({ ...w, name: e.target.value })} /></label>
              <label className="field">Tiêu đề báo cáo<input value={w.report_title} onChange={(e) => setW({ ...w, report_title: e.target.value })} /></label>
              <label className="field">Kính gửi<input value={w.recipient} onChange={(e) => setW({ ...w, recipient: e.target.value })} /></label>
            </div>
            {can('manager') && <div><button type="button" className="btn pri" onClick={() => saveWs(w)}>Lưu</button></div>}
          </fieldset>
        </Section>

        <Section title="Thành viên" text="Chủ sở hữu và Quản lý được mời người khác. Người được mời tạo tài khoản bằng đúng email đó là tự vào nhóm.">
          <div style={{ display: 'grid', gap: 8 }}>
            {members.map((m) => (
              <div key={m.user_id} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', borderBottom: '1px solid var(--line)', paddingBottom: 8 }}>
                <Avatar name={m.profile?.full_name || m.profile?.email || '?'} />
                <span style={{ flex: '1 1 200px' }}><b>{m.profile?.full_name || 'Chưa đặt tên'}</b><br /><span className="small mute">{m.profile?.email}</span></span>
                {role === 'owner' && m.user_id !== session?.user.id ? <>
                  <select className="input" value={m.role} onChange={(e) => setRole(m.user_id, e.target.value as Role)} aria-label="Vai trò">{Object.entries(ROLE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                  <button type="button" className="iconbtn" aria-label="Xóa khỏi nhóm" onClick={() => kick(m.user_id)}><Trash2 size={18} /></button>
                </> : <span className="pill">{ROLE[m.role]}</span>}
              </div>))}
            {invites.map((i) => <div key={i.id} style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Mail size={18} /><span style={{ flex: 1 }}>{i.email} <span className="small mute">· đã mời làm {ROLE[i.role]}</span></span>{can('manager') && <button type="button" className="iconbtn" aria-label="Hủy lời mời" onClick={() => unInvite(i.id)}><Trash2 size={18} /></button>}</div>)}
          </div>
          {can('manager') && <form onSubmit={invite} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input className="input" type="email" required placeholder="email@congty.vn" value={inv.email} onChange={(e) => setInv({ ...inv, email: e.target.value })} style={{ flex: '1 1 240px' }} aria-label="Email" />
            <select className="input" value={inv.role} onChange={(e) => setInv({ ...inv, role: e.target.value as Role })} aria-label="Vai trò"><option value="manager">Quản lý</option><option value="member">Thành viên</option><option value="viewer">Chỉ xem (lãnh đạo)</option></select>
            <button className="btn pri" type="submit">Mời</button>
          </form>}
          <p className="small mute">Quyền: Chủ sở hữu toàn quyền · Quản lý sửa mọi thứ và mời người · Thành viên thêm, sửa dự án và công việc · Chỉ xem đọc báo cáo, phù hợp cho lãnh đạo.</p>
        </Section>

        <Section title="Báo cáo tự động" text="Đầu mỗi kỳ, hệ thống tự lập báo cáo kỳ vừa kết thúc, lưu vào Lịch sử báo cáo và gửi email cho bạn (nếu máy chủ đã cấu hình gửi thư).">
          {(['week', 'month', 'quarter', 'half', 'year'] as PeriodType[]).map((t) => { const s = sch.find((x) => x.period_type === t); return (
            <div key={t} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <label className="check" style={{ width: 140 }}><input type="checkbox" checked={!!s?.enabled} onChange={(e) => toggleSchedule(t, e.target.checked)} />Báo cáo {PT[t].toLowerCase()}</label>
              {s?.enabled && <>
                <select className="input" value={s.scope} onChange={(e) => updSchedule(s.id, { scope: e.target.value as 'mine' | 'all' })} aria-label="Phạm vi"><option value="mine">Công việc của tôi</option><option value="all">Cả nhóm</option></select>
                <input className="input" type="email" defaultValue={s.email} onBlur={(e) => updSchedule(s.id, { email: e.target.value })} placeholder="Email nhận" aria-label="Email nhận" style={{ flex: '1 1 220px' }} />
              </>}
            </div>); })}
        </Section>

        <Section title="Tài khoản">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input className="input" type="password" minLength={6} placeholder="Mật khẩu mới" value={pw} onChange={(e) => setPw(e.target.value)} aria-label="Mật khẩu mới" />
            <button type="button" className="btn" onClick={async () => { const { error } = await sb().auth.updateUser({ password: pw }); toast(error ? error.message : 'Đã đổi mật khẩu'); setPw(''); }} disabled={pw.length < 6}>Đổi mật khẩu</button>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input className="input" placeholder="Tên không gian mới (ví dụ: Phòng Kế hoạch)" value={newWs} onChange={(e) => setNewWs(e.target.value)} aria-label="Tên không gian mới" style={{ flex: '1 1 260px' }} />
            <button type="button" className="btn" disabled={!newWs.trim()} onClick={() => { createWs(newWs.trim()); setNewWs(''); }}>Tạo không gian mới</button>
          </div>
        </Section>
      </div>
    </>
  );
}
