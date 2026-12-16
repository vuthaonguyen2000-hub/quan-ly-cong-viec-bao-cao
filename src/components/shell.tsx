'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Award, Database, Inbox, PenLine, Users, CalendarDays, ChartGantt, FileText, FolderKanban, LayoutDashboard, ListChecks, LogOut, Menu, Settings, Target } from 'lucide-react';
import { useData } from './data';
import { configured } from '@/lib/supabase';
import { ROLE } from '@/lib/types';
import { SetupNotice } from './setup';

const NAV = [
  ['Làm việc', [['/dashboard', 'Tổng quan', LayoutDashboard], ['/daily', 'Nhập liệu hằng ngày', PenLine], ['/my-work', 'Việc của tôi', Inbox], ['/projects', 'Dự án', FolderKanban], ['/tasks', 'Công việc', ListChecks]]],
  ['Kế hoạch', [['/timeline', 'Tiến độ (Gantt)', ChartGantt], ['/calendar', 'Lịch', CalendarDays], ['/goals', 'Mục tiêu & KPI', Target], ['/workload', 'Khối lượng việc', Users]]],
  ['Trình bày', [['/reports', 'Báo cáo', FileText], ['/portfolio', 'Portfolio', Award]]],
  ['Hệ thống', [['/data', 'Quản lý dữ liệu', Database], ['/settings', 'Cài đặt & nhóm', Settings]]],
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
        {NAV.map(([sec, items]) => (
          <div key={sec} style={{ display: 'grid', gap: 2 }}>
            <span className="sec">{sec}</span>
            {items.map(([href, label, Icon]) => (
              <Link key={href} href={href} className={'nav' + (path.startsWith(href) ? ' on' : '')}><Icon size={17} strokeWidth={1.9} />{label}</Link>
            ))}
          </div>
        ))}
        <div className="ws">
          {workspaces.length > 1 ? (
            <label style={{ display: 'grid', gap: 4 }}><span className="mute">Không gian</span>
              <select value={ws?.id || ''} onChange={(e) => switchWs(e.target.value)}>{workspaces.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></label>
          ) : <span className="mute">{ws?.name}</span>}
          <div className="me">
            <span className="avatar">{(profile?.full_name || session?.user.email || '?').trim().split(/\s+/).pop()?.[0]?.toUpperCase()}</span>
            <span style={{ flex: 1, minWidth: 0 }}><b>{profile?.full_name || session?.user.email}</b><span className="mute">{role ? ROLE[role] : ''}</span></span>
            <button type="button" className="iconbtn" onClick={signOut} aria-label="Đăng xuất" title="Đăng xuất"><LogOut size={17} /></button>
          </div>
        </div>
      </aside>
      <div className="main">
        <div className="topbar noprint"><button type="button" className="iconbtn" onClick={() => setOpen(true)} aria-label="Mở menu"><Menu size={20} /></button><Logo />Công việc &amp; Báo cáo</div>
        {!ready || !session ? <p className="page mute">Đang tải dữ liệu…</p> : <div className="page">{children}</div>}
      </div>
    </div>
  );
}
