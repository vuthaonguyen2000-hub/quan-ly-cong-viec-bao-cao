'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useData } from '@/components/data';
import { Logo } from '@/components/shell';
import { SetupNotice } from '@/components/setup';
import { configured, sb } from '@/lib/supabase';

function Art() {
  return (
    <svg viewBox="0 0 520 300" width="100%" style={{ maxWidth: 560 }} aria-hidden>
      <defs>
        <linearGradient id="g1" x1="0" x2="1"><stop offset="0" stopColor="#b8871b" /><stop offset="1" stopColor="#f0d27a" /></linearGradient>
        <linearGradient id="g2" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fffaf0" /><stop offset="1" stopColor="#efe2bf" /></linearGradient>
      </defs>
      <ellipse cx="260" cy="282" rx="230" ry="14" fill="#000" opacity=".35" />
      <g transform="rotate(-8 170 150)"><rect x="70" y="40" width="190" height="240" rx="10" fill="#3a2c0c" /><rect x="80" y="52" width="170" height="216" rx="6" fill="#4a3a14" /></g>
      <rect x="150" y="22" width="210" height="260" rx="10" fill="url(#g2)" />
      <rect x="150" y="22" width="210" height="44" rx="10" fill="url(#g1)" />
      <rect x="150" y="56" width="210" height="10" fill="url(#g1)" />
      <rect x="172" y="36" width="110" height="10" rx="5" fill="#1a1408" opacity=".75" />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={172 + i * 42} y={150 - [30, 52, 40, 70][i]} width="28" height={[30, 52, 40, 70][i]} rx="3" fill={i === 3 ? '#1a1408' : '#cfa22e'} />)}
      <rect x="168" y="150" width="174" height="2" fill="#1a1408" />
      {[0, 1, 2, 3].map((i) => <rect key={i} x="172" y={172 + i * 22} width={[160, 130, 150, 90][i]} height="8" rx="4" fill="#cdbb8c" />)}
      <circle cx="400" cy="200" r="58" fill="#1a1408" stroke="url(#g1)" strokeWidth="6" />
      <circle cx="400" cy="200" r="38" fill="none" stroke="#3a2c0c" strokeWidth="14" />
      <circle cx="400" cy="200" r="38" fill="none" stroke="url(#g1)" strokeWidth="14" strokeDasharray="170 239" transform="rotate(-90 400 200)" />
      <text x="400" y="206" textAnchor="middle" fontSize="18" fontWeight="800" fill="#f6ecd2">71%</text>
    </svg>
  );
}

export default function Login() {
  const { session, ready } = useData(); const r = useRouter();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [name, setName] = useState('');
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (ready && session) r.replace('/dashboard'); }, [ready, session, r]);
  if (!configured) return <SetupNotice />;

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg('');
    const c = sb();
    if (mode === 'in') {
      const { error } = await c.auth.signInWithPassword({ email, password: pw });
      if (error) setMsg(error.message === 'Invalid login credentials' ? 'Email hoặc mật khẩu không đúng.' : error.message);
    } else {
      const { data, error } = await c.auth.signUp({ email, password: pw, options: { data: { full_name: name }, emailRedirectTo: window.location.origin + '/dashboard' } });
      if (error) setMsg(error.message);
      else if (!data.session) setMsg('Đã gửi email xác nhận. Bạn mở hộp thư, bấm vào liên kết rồi quay lại đăng nhập.');
    }
    setBusy(false);
  }
  async function reset() {
    if (!email) { setMsg('Nhập email trước, rồi bấm lại “Quên mật khẩu”.'); return; }
    const { error } = await sb().auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/settings' });
    setMsg(error ? error.message : 'Đã gửi email đặt lại mật khẩu.');
  }

  return (
    <main className="auth">
      <section className="art">
        <div className="brand" style={{ padding: 0 }}><Logo />Công việc &amp; Báo cáo</div>
        <Art />
        <div style={{ display: 'grid', gap: 10, maxWidth: 520 }}>
          <h1 style={{ color: '#f6ecd2' }}>Báo cáo trình lãnh đạo, tự lập từ công việc hằng ngày</h1>
          <p style={{ opacity: 0.8 }}>Theo dõi dự án, công việc và KPI của cả nhóm. Chọn kỳ tuần, tháng, quý hay năm là có ngay báo cáo có trang bìa, biểu đồ, so sánh kỳ trước, xuất PDF và Word.</p>
        </div>
      </section>
      <section className="form">
        <div className="seg" role="tablist">
          <button type="button" className={mode === 'in' ? 'on' : ''} onClick={() => setMode('in')}>Đăng nhập</button>
          <button type="button" className={mode === 'up' ? 'on' : ''} onClick={() => setMode('up')}>Tạo tài khoản</button>
        </div>
        <h2>{mode === 'in' ? 'Chào mừng trở lại' : 'Tạo tài khoản mới'}</h2>
        <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
          {mode === 'up' && <label className="field">Họ và tên<input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>}
          <label className="field">Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
          <label className="field">Mật khẩu<input type="password" required minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} /></label>
          <button className="btn gold" disabled={busy} type="submit">{busy ? 'Đang xử lý…' : mode === 'in' ? 'Đăng nhập' : 'Tạo tài khoản'}</button>
        </form>
        {mode === 'in' && <button type="button" className="btn ghost sm" style={{ justifySelf: 'start' }} onClick={reset}>Quên mật khẩu</button>}
        {msg && <p role="status" style={{ background: 'var(--pale)', color: 'var(--paleink)', padding: '10px 14px', borderRadius: 10, fontWeight: 600 }}>{msg}</p>}
        <p className="small mute">Được mời vào nhóm? Tạo tài khoản bằng đúng email được mời, bạn sẽ tự động vào nhóm.</p>
      </section>
    </main>
  );
}
