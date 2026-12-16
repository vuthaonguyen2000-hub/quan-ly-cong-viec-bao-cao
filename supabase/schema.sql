-- =====================================================================
-- Quản lý công việc & Báo cáo — cơ sở dữ liệu Supabase (PostgreSQL)
-- Chạy toàn bộ tệp này một lần trong Supabase > SQL Editor.
-- Chạy lại an toàn: các lệnh dùng IF NOT EXISTS / OR REPLACE.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Hồ sơ người dùng ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text default '',
  position text default '',
  unit text default '',
  parent_unit text default '',
  place text default '',
  bio text default '',
  skills text default '',
  contact text default '',
  portfolio_slug text unique,
  portfolio_public boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- Không gian làm việc (nhóm) ----------
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  report_title text not null default 'Báo cáo kết quả công việc',
  recipient text not null default 'Ban Lãnh đạo',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','manager','member','viewer')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table if not exists public.workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null,
  role text not null default 'member' check (role in ('manager','member','viewer')),
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (workspace_id, email)
);

-- ---------- Dự án ----------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  code text default '',
  unit text default '',
  my_role text default '',
  owner_id uuid references auth.users(id) on delete set null,
  status text not null default 'doing' check (status in ('todo','doing','hold','done')),
  priority text not null default 'mid' check (priority in ('high','mid','low')),
  start_date date,
  end_date date,
  progress int not null default 0 check (progress between 0 and 100),
  description text default '',
  outcomes text default '',
  tags text default '',
  color text default '#a87a00',
  in_portfolio boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Công việc ----------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  description text default '',
  status text not null default 'todo' check (status in ('todo','doing','hold','done')),
  priority text not null default 'mid' check (priority in ('high','mid','low')),
  assignee_id uuid references auth.users(id) on delete set null,
  start_date date,
  due_date date,
  done_date date,
  progress int not null default 0 check (progress between 0 and 100),
  hours numeric not null default 0,
  result text default '',
  issue text default '',
  next_step text default '',
  sort_order double precision not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Mục tiêu / KPI ----------
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  owner_id uuid references auth.users(id) on delete set null,
  name text not null,
  unit text default '',
  target numeric not null default 0,
  actual numeric not null default 0,
  direction text not null default 'up' check (direction in ('up','down')),
  start_date date,
  end_date date,
  note text default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Báo cáo (nháp và bản chính thức đã lưu) ----------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  period_type text not null,
  period_start date not null,
  period_end date not null,
  scope_project_id uuid references public.projects(id) on delete set null,
  scope_user_id uuid references auth.users(id) on delete set null,
  title text default '',
  summary text default '',
  proposals text default '',
  style text default 'formal',
  snapshot jsonb,
  status text not null default 'draft' check (status in ('draft','final')),
  auto boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Lịch báo cáo tự động ----------
create table if not exists public.report_schedules (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  period_type text not null check (period_type in ('week','month','quarter','half','year')),
  scope text not null default 'mine' check (scope in ('mine','all')),
  email text default '',
  enabled boolean not null default true,
  last_period_start date,
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id, period_type)
);

create index if not exists tasks_ws_idx on public.tasks(workspace_id);
create index if not exists tasks_project_idx on public.tasks(project_id);
create index if not exists projects_ws_idx on public.projects(workspace_id);
create index if not exists goals_ws_idx on public.goals(workspace_id);
create index if not exists reports_ws_idx on public.reports(workspace_id, period_type, period_start);

-- ---------- Hàm phân quyền ----------
create or replace function public.ws_role(ws uuid) returns text
language sql stable security definer set search_path = public as $$
  select role from public.workspace_members where workspace_id = ws and user_id = auth.uid()
$$;

create or replace function public.ws_can(ws uuid, min_role text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select case role when 'owner' then 4 when 'manager' then 3 when 'member' then 2 else 1 end
       from public.workspace_members where workspace_id = ws and user_id = auth.uid())
    >= case min_role when 'owner' then 4 when 'manager' then 3 when 'member' then 2 else 1 end,
    false)
$$;

-- Tự tạo hồ sơ khi có người đăng ký
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Tạo không gian mới, người tạo là chủ sở hữu
create or replace function public.create_workspace(ws_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare new_id uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into public.workspaces (name, created_by) values (ws_name, auth.uid()) returning id into new_id;
  insert into public.workspace_members (workspace_id, user_id, role) values (new_id, auth.uid(), 'owner');
  return new_id;
end $$;

-- Nhận các lời mời gửi tới email của người đang đăng nhập
create or replace function public.accept_invites() returns int
language plpgsql security definer set search_path = public as $$
declare n int := 0; inv record; my_email text;
begin
  select email into my_email from auth.users where id = auth.uid();
  for inv in select * from public.workspace_invites where lower(email) = lower(my_email) loop
    insert into public.workspace_members (workspace_id, user_id, role)
      values (inv.workspace_id, auth.uid(), inv.role) on conflict do nothing;
    delete from public.workspace_invites where id = inv.id;
    n := n + 1;
  end loop;
  return n;
end $$;

-- Portfolio công khai (chỉ khi người dùng bật công khai)
create or replace function public.public_portfolio(slug text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'profile', jsonb_build_object('full_name', p.full_name, 'position', p.position, 'unit', p.unit,
       'bio', p.bio, 'skills', p.skills, 'contact', p.contact),
    'projects', coalesce((select jsonb_agg(to_jsonb(x) order by coalesce(x.end_date, x.start_date) desc nulls last)
       from (select name, my_role, unit, status, start_date, end_date, description, outcomes, tags, color
               from public.projects where in_portfolio and (owner_id = p.id or created_by = p.id)) x), '[]'::jsonb),
    'stats', jsonb_build_object(
       'projects', (select count(*) from public.projects where owner_id = p.id or created_by = p.id),
       'projects_done', (select count(*) from public.projects where (owner_id = p.id or created_by = p.id) and status = 'done'),
       'tasks_done', (select count(*) from public.tasks where (assignee_id = p.id or (assignee_id is null and created_by = p.id)) and status = 'done'))
  )
  from public.profiles p where p.portfolio_slug = slug and p.portfolio_public
$$;
grant execute on function public.public_portfolio(text) to anon, authenticated;

-- updated_at tự động
create or replace function public.touch() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['projects','tasks','goals','reports'] loop
    execute format('drop trigger if exists touch_%1$s on public.%1$s', t);
    execute format('create trigger touch_%1$s before update on public.%1$s for each row execute function public.touch()', t);
  end loop;
end $$;

-- ---------- Bảo mật theo hàng (RLS) ----------
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invites enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.goals enable row level security;
alter table public.reports enable row level security;
alter table public.report_schedules enable row level security;

-- Hồ sơ: tự sửa của mình; xem hồ sơ của người cùng nhóm
drop policy if exists profiles_self on public.profiles;
create policy profiles_self on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists profiles_team on public.profiles;
create policy profiles_team on public.profiles for select using (
  exists (select 1 from public.workspace_members a join public.workspace_members b on a.workspace_id = b.workspace_id
          where a.user_id = auth.uid() and b.user_id = profiles.id));

drop policy if exists ws_read on public.workspaces;
create policy ws_read on public.workspaces for select using (public.ws_can(id, 'viewer'));
drop policy if exists ws_update on public.workspaces;
create policy ws_update on public.workspaces for update using (public.ws_can(id, 'manager'));
drop policy if exists ws_delete on public.workspaces;
create policy ws_delete on public.workspaces for delete using (public.ws_can(id, 'owner'));

drop policy if exists wm_read on public.workspace_members;
create policy wm_read on public.workspace_members for select using (public.ws_can(workspace_id, 'viewer'));
drop policy if exists wm_manage on public.workspace_members;
create policy wm_manage on public.workspace_members for update using (public.ws_can(workspace_id, 'owner'));
drop policy if exists wm_remove on public.workspace_members;
create policy wm_remove on public.workspace_members for delete using (public.ws_can(workspace_id, 'owner') or user_id = auth.uid());

drop policy if exists wi_all on public.workspace_invites;
create policy wi_all on public.workspace_invites for all using (public.ws_can(workspace_id, 'manager')) with check (public.ws_can(workspace_id, 'manager'));

-- Dự án, KPI: mọi thành viên xem; từ "member" trở lên được thêm/sửa; "manager" trở lên được xóa
do $$ declare t text; begin
  foreach t in array array['projects','goals','tasks'] loop
    execute format('drop policy if exists %1$s_read on public.%1$s', t);
    execute format('create policy %1$s_read on public.%1$s for select using (public.ws_can(workspace_id, ''viewer''))', t);
    execute format('drop policy if exists %1$s_ins on public.%1$s', t);
    execute format('create policy %1$s_ins on public.%1$s for insert with check (public.ws_can(workspace_id, ''member''))', t);
    execute format('drop policy if exists %1$s_upd on public.%1$s', t);
    execute format('create policy %1$s_upd on public.%1$s for update using (public.ws_can(workspace_id, ''member''))', t);
    execute format('drop policy if exists %1$s_del on public.%1$s', t);
    execute format('create policy %1$s_del on public.%1$s for delete using (public.ws_can(workspace_id, ''manager'') or created_by = auth.uid())', t);
  end loop;
end $$;

drop policy if exists reports_read on public.reports;
create policy reports_read on public.reports for select using (public.ws_can(workspace_id, 'viewer'));
drop policy if exists reports_write on public.reports;
create policy reports_write on public.reports for insert with check (public.ws_can(workspace_id, 'member'));
drop policy if exists reports_upd on public.reports;
create policy reports_upd on public.reports for update using (created_by = auth.uid() or public.ws_can(workspace_id, 'manager'));
drop policy if exists reports_del on public.reports;
create policy reports_del on public.reports for delete using (created_by = auth.uid() or public.ws_can(workspace_id, 'manager'));

drop policy if exists sched_own on public.report_schedules;
create policy sched_own on public.report_schedules for all using (user_id = auth.uid()) with check (user_id = auth.uid() and public.ws_can(workspace_id, 'member'));

-- ---------- Đồng bộ thời gian thực ----------
do $$ begin
  begin alter publication supabase_realtime add table public.projects; exception when others then null; end;
  begin alter publication supabase_realtime add table public.tasks; exception when others then null; end;
  begin alter publication supabase_realtime add table public.goals; exception when others then null; end;
end $$;

-- ---------- Giới hạn quyền gọi hàm ----------
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.create_workspace(text) from public, anon;
revoke execute on function public.accept_invites() from public, anon;
grant execute on function public.create_workspace(text) to authenticated;
grant execute on function public.accept_invites() to authenticated;

-- ---------- Nhật ký nhập liệu hằng ngày ----------
create table if not exists public.daily_entries (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  raw text not null default '',
  summary jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists daily_entries_ws_date on public.daily_entries (workspace_id, entry_date desc);
alter table public.daily_entries enable row level security;
drop policy if exists daily_read on public.daily_entries;
create policy daily_read on public.daily_entries for select using (user_id = auth.uid() or public.ws_can(workspace_id, 'manager'));
drop policy if exists daily_ins on public.daily_entries;
create policy daily_ins on public.daily_entries for insert with check (user_id = auth.uid() and public.ws_can(workspace_id, 'member'));
drop policy if exists daily_del on public.daily_entries;
create policy daily_del on public.daily_entries for delete using (user_id = auth.uid());

-- ---------- Giờ bắt đầu công việc (nhập từ khung hằng ngày) ----------
alter table public.tasks add column if not exists start_time text default '';
