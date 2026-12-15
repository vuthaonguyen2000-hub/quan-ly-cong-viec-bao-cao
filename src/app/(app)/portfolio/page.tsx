'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Copy, Globe, Printer } from 'lucide-react';
import { useData } from '@/components/data';
import { PortfolioView, type PortfolioData } from '@/components/portfolio-view';

export default function Portfolio() {
  const { profile, projects, tasks, session, saveProfile, toast } = useData();
  const uid = session?.user.id;
  const mineP = projects.filter((p) => p.owner_id === uid || p.created_by === uid);
  const [slug, setSlug] = useState(profile?.portfolio_slug || '');
  const d: PortfolioData = {
    profile: { full_name: profile?.full_name || '', position: profile?.position || '', unit: profile?.unit || '', bio: profile?.bio || '', skills: profile?.skills || '', contact: profile?.contact || '' },
    projects: mineP.filter((p) => p.in_portfolio).sort((a, b) => String(b.end_date || b.start_date || '').localeCompare(a.end_date || a.start_date || '')),
    stats: { projects: mineP.length, projects_done: mineP.filter((p) => p.status === 'done').length, tasks_done: tasks.filter((t) => t.status === 'done' && (t.assignee_id === uid || (!t.assignee_id && t.created_by === uid))).length },
  };
  const url = typeof window !== 'undefined' && profile?.portfolio_slug ? `${window.location.origin}/p/${profile.portfolio_slug}` : '';
  return (
    <>
      <div className="pagehead noprint">
        <div><h1>Portfolio cá nhân</h1><p>Gồm các dự án bạn phụ trách được đánh dấu “Đưa vào portfolio”. Sửa giới thiệu, kỹ năng ở <Link href="/settings">Cài đặt</Link>.</p></div>
        <button type="button" className="btn pri" onClick={() => window.print()}><Printer size={18} />In / Xuất PDF</button>
      </div>
      <div className="card noprint" style={{ marginBottom: 20, display: 'grid', gap: 12 }}>
        <b><Globe size={18} style={{ verticalAlign: -3 }} /> Trang công khai</b>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="mute">/p/</span>
          <input className="input" style={{ width: 220 }} value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))} placeholder="ten-cua-ban" aria-label="Đường dẫn" />
          <label className="check"><input type="checkbox" checked={!!profile?.portfolio_public} onChange={(e) => saveProfile({ portfolio_public: e.target.checked, portfolio_slug: slug || null })} />Cho phép ai có link cũng xem được</label>
          <button type="button" className="btn sm" onClick={() => saveProfile({ portfolio_slug: slug || null })}>Lưu đường dẫn</button>
        </div>
        {profile?.portfolio_public && url && <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><a href={url} target="_blank" rel="noreferrer">{url}</a><button type="button" className="btn sm ghost" onClick={async () => { try { await navigator.clipboard.writeText(url); toast('Đã sao chép link'); } catch { toast('Không sao chép được'); } }}><Copy size={16} />Sao chép</button></div>}
        <span className="small mute">Trang công khai chỉ hiện giới thiệu, số liệu tổng và các dự án đã chọn; không hiện công việc chi tiết.</span>
      </div>
      <PortfolioView d={d} />
    </>
  );
}
