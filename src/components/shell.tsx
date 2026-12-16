'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Award, Database, Inbox, PenLine, Plus, Users, CalendarDays, ChartGantt, FileText, FolderKanban, History, LayoutDashboard, ListChecks, LogOut, Menu, Settings, Target, X } from 'lucide-react';
import { GoalForm, ProjectForm, TaskForm } from './forms';
import { useData } from './data';
import { configured } from '@/lib/supabase';
import { ROLE } from '@/lib/types';
import { SetupNotice } from './setup';

// Menu sắp theo thứ tự làm việc trong ngày: ghi nhận → quản lý → theo dõi → báo cáo. Mỗi mục có một màu kẹo riêng.
const NAV = [
  ['Hằng ngày', [['/dashboard', 'Tổng quan', LayoutDashboard, '#9b7bff'], ['/daily', 'Nhập liệu hằng ngày', PenLine, '#ff6fa5'], ['/my-work', 'Việc của tôi', Inbox, '#4fa8f7']]],
  ['Quản lý', [['/projects', 'Dự án', FolderKanban, '#ff8a65'], ['/tasks', 'Công việc', ListChecks, '#2fc59a'], ['/goals', 'Mục tiêu & KPI', Target, '#c77dff']]],
  ['Theo dõi', [['/timeline', 'Tiến độ (Gantt)', ChartGantt, '#22b8c4'], ['/calendar', 'Lịch', CalendarDays, '#ff6fa5'], ['/workload', 'Khối lượng việc', Users, '#6f7cff']]],
  ['Báo cáo', [['/reports', 'Kho báo cáo', FileText, '#9b7bff'], ['/reports/history', 'Lịch sử báo cáo', History, '#4fa8f7'], ['/portfolio', 'Portfolio', Award, '#ff8a65']]],
  ['Hệ thống', [['/data', 'Quản lý dữ liệu', Database, '#a3a9c2'], ['/settings', 'Cài đặt & nhóm', Settings, '#a3a9c2']]],
] as const;

type Make = 'task' | 'project' | 'goal' | null;
/** Nút "Tạo mới" dùng chung: ở đầu thanh bên và nút nổi trên điện thoại. */
function NewMenu({ open, setOpen, pick, cls }: { open: boolean; setOpen: (v: boolean) => void; pick: (m: Make) => void; cls: string }) {
  const router = useRouter();
  return (
    <div className={cls}>
      <button type="button" className="newbtn" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={18} /> : <Plus size={18} strokeWidth={2.6} />}<span>Tạo mới</span></button>
      {open && <div className="newmenu" role="menu">
        <button type="button" role="menuitem" style={{ ['--c' as string]: '#ff6fa5' }} onClick={() => { setOpen(false); router.push('/daily'); }}><i><PenLine size={16} /></i><span><b>Nhập liệu hằng ngày</b><em>Gõ tự do, hệ thống tự phân loại</em></span></button>
        <button type="button" role="menuitem" style={{ ['--c' as string]: '#2fc59a' }} onClick={() => pick('task')}><i><ListChecks size={16} /></i><span><b>Công việc</b><em>Một đầu việc cụ thể</em></span></button>
        <button type="button" role="menuitem" style={{ ['--c' as string]: '#ff8a65' }} onClick={() => pick('project')}><i><FolderKanban size={16} /></i><span><b>Dự án</b><em>Nhóm nhiều công việc</em></span></button>
        <button type="button" role="menuitem" style={{ ['--c' as string]: '#c77dff' }} onClick={() => pick('goal')}><i><Target size={16} /></i><span><b>Mục tiêu / KPI</b><em>Chỉ tiêu cần đạt</em></span></button>
        <button type="button" role="menuitem" style={{ ['--c' as string]: '#9b7bff' }} onClick={() => { setOpen(false); router.push('/reports'); }}><i><FileText size={16} /></i><span><b>Báo cáo</b><em>Chọn mẫu trong kho báo cáo</em></span></button>
      </div>}
    </div>
  );
}

const isOn = (path: string, href: string) => href === '/reports' ? path === '/reports' : path.startsWith(href);

export function Logo() {
  return <span className="logo" aria-hidden><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M6 3h9l4 4v14H6z" /><path d="M9 13l2.5 2.5L16 11" /></svg></span>;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { ready, session, ws, workspaces, switchWs, role, signOut, profile } = useData();
  const path = usePathname(); const router = useRouter();
  const [open, setOpen] = useState(false); const [menu, setMenu] = useState(false); const [make, setMake] = useState<Make>(null);
  const pick = (m: Make) => { setMenu(false); setOpen(false); setMake(m); };
  useEffect(() => { if (ready && !session && configured) router.replace('/login'); }, [ready, session, router]);
  useEffect(() => { setOpen(false); setMenu(false); }, [path]);
  if (!configured) return <SetupNotice />;
  return (
    <div className="shell">
      <aside className={'side noprint' + (open ? ' open' : '')}>
        <div className="brand"><Logo />Công việc &amp; Báo cáo</div>
        {session && <NewMenu open={menu} setOpen={setMenu} pick={pick} cls="newwrap" />}
        {NAV.map(([sec, items]) => (
          <div key={sec} style={{ display: 'grid', gap: 2 }}>
            <span className="sec">{sec}</span>
            {items.map(([href, label, Icon, c]) => (
              <Link key={href} href={href} style={{ ['--c' as string]: c }} className={'nav' + (isOn(path, href) ? ' on' : '')}><i className="ic"><Icon size={16} strokeWidth={2.1} /></i>{label}</Link>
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
      {session && <NewMenu open={menu && !open} setOpen={setMenu} pick={pick} cls="fabwrap noprint" />}
      {make === 'task' && <TaskForm task={null} onClose={() => setMake(null)} />}
      {make === 'project' && <ProjectForm onClose={() => setMake(null)} />}
      {make === 'goal' && <GoalForm goal={null} onClose={() => setMake(null)} />}
    </div>
  );
}
