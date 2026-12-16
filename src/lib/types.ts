export type Status = 'todo' | 'doing' | 'hold' | 'done';
export type Priority = 'high' | 'mid' | 'low';
export type Role = 'owner' | 'manager' | 'member' | 'viewer';

export interface Profile {
  id: string; email: string | null; full_name: string; position: string; unit: string; parent_unit: string;
  place: string; bio: string; skills: string; contact: string; portfolio_slug: string | null; portfolio_public: boolean;
}
export interface Workspace { id: string; name: string; report_title: string; recipient: string; created_by: string | null }
export interface Member { workspace_id: string; user_id: string; role: Role; profile?: Profile }
export interface Invite { id: string; workspace_id: string; email: string; role: Role }
export interface Project {
  id: string; workspace_id: string; name: string; code: string; unit: string; my_role: string; owner_id: string | null;
  status: Status; priority: Priority; start_date: string | null; end_date: string | null; progress: number;
  description: string; outcomes: string; tags: string; color: string; in_portfolio: boolean; created_by: string | null;
}
export interface Task {
  id: string; workspace_id: string; project_id: string | null; title: string; description: string; status: Status;
  priority: Priority; assignee_id: string | null; start_date: string | null; due_date: string | null; done_date: string | null;
  progress: number; hours: number; result: string; issue: string; next_step: string; sort_order: number; created_by: string | null;
  start_time?: string | null;
}
export interface Goal {
  id: string; workspace_id: string; project_id: string | null; owner_id: string | null; name: string; unit: string;
  target: number; actual: number; direction: 'up' | 'down'; start_date: string | null; end_date: string | null; note: string;
  created_by: string | null;
}
export interface ReportRow {
  id: string; workspace_id: string; period_type: string; period_start: string; period_end: string;
  scope_project_id: string | null; scope_user_id: string | null; title: string; summary: string; proposals: string;
  style: string; snapshot: unknown; status: 'draft' | 'final'; auto: boolean; created_by: string | null; created_at: string;
}
export interface Schedule {
  id: string; workspace_id: string; user_id: string; period_type: string; scope: 'mine' | 'all'; email: string; enabled: boolean;
  last_period_start: string | null;
}

export const ST: Record<Status, string> = { todo: 'Chưa bắt đầu', doing: 'Đang thực hiện', hold: 'Tạm dừng', done: 'Hoàn thành' };
export const PR: Record<Priority, string> = { high: 'Cao', mid: 'Trung bình', low: 'Thấp' };
export const ROLE: Record<Role, string> = { owner: 'Chủ sở hữu', manager: 'Quản lý', member: 'Thành viên', viewer: 'Chỉ xem' };
export const PCOLORS = ['#1d3f8f', '#0f7b5f', '#8e1b3a', '#4f46e5', '#0e7c86', '#7a2e6b', '#475569', '#0369a1'];
