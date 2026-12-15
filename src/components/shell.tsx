'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Award, CalendarDays, ChartGantt, FileText, FolderKanban, LayoutDashboard, ListChecks, LogOut, Menu, Settings, Target } from 'lucide-react';
import { useData } from './data';
import { configured } from '@/lib/supabase';
import { ROLE } from '@/lib/types';
import { SetupNotice } from './setup';

const NAV = [
  ['/dashboard', 'Tổng quan', LayoutDashboard], ['/projects', 'Dự án', FolderKanban], ['/tasks', 'Công việc', ListChecks],
  ['/timeline', 'Tiến độ (Gantt)', ChartGantt], ['/calendar', 'Lịch', CalendarDays], ['/goals', 'Mục tiêu & KPI', Target],
  ['/reports', 'Báo cáo', FileText], ['/portfolio', 'Portfolio', Award], ['/settings', 'Cài đặt & nhóm', Settings],
] as const;

export function Logo() {
  return <span className="logo" aria-hidden><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M6 3h9l4 4v14H6z" /><path d="M9 13l2.5 2.5L16 11" /></svg></span>;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { ready, session, ws, workspaces, switchWs, role, signOut, profile } = useData();
  const path = usePathname(); const router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => { if (ready && !session && configured) router.replace('/login'); }, [ready, session, router]);
  useEffect(() => { setOpen(false); }, [path]);
  if (!configured) return <SetupNotice />;
  return (
    <div className="shell">
      <aside className={'side noprint' + (open ? ' open' : '')}>
        <div className="brand"><Logo />Công việc &amp; Báo cáo</div>
        {NAV.map(([href, label, Icon]) => (
          <Link key={href} href={href} className={'nav' + (path.startsWith(href) ? ' on' : '')}><Icon size={19} />{label}</Link>
        ))}
        <div className="ws">
          {workspaces.length > 1 ? (
            <label style={{ display: 'grid', gap: 4 }}><span style={{ opacity: 0.7 }}>Không gian</span>
              <select value={ws?.id || ''} onChange={(e) => switchWs(e.target.value)}>{workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></label>
          ) : <span style={{ opacity: 0.85 }}>{ws?.name}</span>}
          <span style={{ opacity: 0.6, fontSize: 13 }}>{profile?.full_name || session?.user.email}{role ? ' · ' + ROLE[role] : ''}</span>
          <button type="button" className="btn sm" style={{ borderColor: '#4a3a18', color: '#e9dcb8' }} onClick={signOut}><LogOut size={16} />Đăng xuất</button>
        </div>
      </aside>
      <div className="main">
        <div className="topbar noprint"><button type="button" className="iconbtn" onClick={() => setOpen(true)} aria-label="Mở menu"><Menu /></button>Công việc &amp; Báo cáo</div>
        {!ready || !session ? <p className="page mute">Đang tải dữ liệu…</p> : <div className="page">{children}</div>}
      </div>
    </div>
  );
}
