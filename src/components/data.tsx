'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { configured, sb } from '@/lib/supabase';
import type { Goal, Invite, Member, Profile, Project, Role, Task, Workspace } from '@/lib/types';

type Table = 'projects' | 'tasks' | 'goals';
type Row = Project | Task | Goal;

interface Ctx {
  ready: boolean; session: Session | null; profile: Profile | null; workspaces: Workspace[]; ws: Workspace | null;
  role: Role | null; members: Member[]; invites: Invite[]; projects: Project[]; tasks: Task[]; goals: Goal[];
  names: Record<string, string>;
  switchWs: (id: string) => void; createWs: (name: string) => Promise<void>;
  save: <T extends Row>(table: Table, row: Partial<T> & { id?: string }) => Promise<T | null>;
  remove: (table: Table, id: string) => Promise<void>;
  removeMany: (table: Table, ids: string[]) => Promise<{ deleted: number; failed: number }>;
  saveProfile: (p: Partial<Profile>) => Promise<void>;
  saveWs: (p: Partial<Workspace>) => Promise<void>;
  reloadTeam: () => Promise<void>;
  toast: (msg: string, undo?: () => void) => void;
  can: (min: Role) => boolean;
  signOut: () => Promise<void>;
}
const C = createContext<Ctx | null>(null);
export const useData = () => { const c = useContext(C); if (!c) throw new Error('DataProvider missing'); return c; };

const rank: Record<Role, number> = { owner: 4, manager: 3, member: 2, viewer: 1 };

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [roles, setRoles] = useState<Record<string, Role>>({});
  const [wsId, setWsId] = useState<string | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [t, setT] = useState<{ msg: string; undo?: () => void } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toast = useCallback((msg: string, undo?: () => void) => {
    setT({ msg, undo }); if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setT(null), undo ? 7000 : 3500);
  }, []);

  const setters = useMemo(() => ({ projects: setProjects, tasks: setTasks, goals: setGoals }) as Record<Table, React.Dispatch<React.SetStateAction<Row[]>>>, []);

  // session
  useEffect(() => {
    if (!configured) { setReady(true); return; }
    const c = sb();
    c.auth.getSession().then(({ data }) => { setSession(data.session); if (!data.session) setReady(true); });
    const { data: sub } = c.auth.onAuthStateChange((_e, s) => { setSession(s); if (!s) { setReady(true); setWorkspaces([]); setWsId(null); } });
    return () => sub.subscription.unsubscribe();
  }, []);

  const loadWorkspaces = useCallback(async () => {
    const c = sb();
    await c.rpc('accept_invites');
    const uid = (await c.auth.getUser()).data.user?.id;
    const [{ data: pf }, { data: mem }] = await Promise.all([
      c.from('profiles').select('*').eq('id', uid).maybeSingle(),
      c.from('workspace_members').select('role, workspaces(*)').eq('user_id', uid),
    ]);
    setProfile(pf as Profile);
    let list = ((mem || []) as unknown as { role: Role; workspaces: Workspace }[]).filter((m) => m.workspaces);
    if (!list.length) {
      const name = (pf as Profile)?.full_name ? `Không gian của ${(pf as Profile).full_name}` : 'Không gian làm việc của tôi';
      const { error } = await c.rpc('create_workspace', { ws_name: name });
      if (error) { toast('Không tạo được không gian: ' + error.message); setReady(true); return; }
      const { data: again } = await c.from('workspace_members').select('role, workspaces(*)').eq('user_id', uid);
      list = ((again || []) as unknown as { role: Role; workspaces: Workspace }[]).filter((m) => m.workspaces);
    }
    setWorkspaces(list.map((m) => m.workspaces));
    setRoles(Object.fromEntries(list.map((m) => [m.workspaces.id, m.role])));
    const saved = typeof window !== 'undefined' ? localStorage.getItem('ws') : null;
    setWsId((cur) => cur && list.some((m) => m.workspaces.id === cur) ? cur : saved && list.some((m) => m.workspaces.id === saved) ? saved : list[0]?.workspaces.id || null);
  }, [toast]);

  useEffect(() => { if (session) loadWorkspaces(); }, [session, loadWorkspaces]);

  const reloadTeam = useCallback(async () => {
    if (!wsId) return;
    const c = sb();
    const [{ data: m }, { data: inv }] = await Promise.all([
      c.from('workspace_members').select('workspace_id, user_id, role').eq('workspace_id', wsId),
      c.from('workspace_invites').select('*').eq('workspace_id', wsId),
    ]);
    const ids = (m || []).map((x) => x.user_id);
    const { data: pfs } = ids.length ? await c.from('profiles').select('*').in('id', ids) : { data: [] };
    const pmap = Object.fromEntries(((pfs || []) as Profile[]).map((p) => [p.id, p]));
    setMembers(((m || []) as Member[]).map((x) => ({ ...x, profile: pmap[x.user_id] })));
    setInvites((inv || []) as Invite[]);
  }, [wsId]);

  // workspace data + realtime
  useEffect(() => {
    if (!wsId) return;
    const c = sb(); let alive = true;
    localStorage.setItem('ws', wsId);
    (async () => {
      const [p, tk, g] = await Promise.all([
        c.from('projects').select('*').eq('workspace_id', wsId).order('created_at'),
        c.from('tasks').select('*').eq('workspace_id', wsId).order('sort_order').limit(5000),
        c.from('goals').select('*').eq('workspace_id', wsId).order('created_at'),
      ]);
      if (!alive) return;
      setProjects((p.data || []) as Project[]); setTasks((tk.data || []) as Task[]); setGoals((g.data || []) as Goal[]);
      await reloadTeam();
      setReady(true);
    })();
    const ch = c.channel('ws-' + wsId);
    (['projects', 'tasks', 'goals'] as Table[]).forEach((tb) => {
      ch.on('postgres_changes', { event: '*', schema: 'public', table: tb, filter: `workspace_id=eq.${wsId}` }, (ev) => {
        const set = setters[tb];
        if (ev.eventType === 'DELETE') set((xs) => xs.filter((x) => x.id !== (ev.old as Row).id));
        else { const row = ev.new as Row; set((xs) => xs.some((x) => x.id === row.id) ? xs.map((x) => (x.id === row.id ? row : x)) : [...xs, row]); }
      });
    });
    ch.subscribe();
    return () => { alive = false; c.removeChannel(ch); };
  }, [wsId, reloadTeam, setters]);

  const save = useCallback(async <T extends Row>(table: Table, row: Partial<T> & { id?: string }) => {
    const c = sb(); const set = setters[table];
    const uid = session?.user.id;
    if (row.id) {
      let before: Row | undefined;
      set((xs) => xs.map((x) => { if (x.id === row.id) { before = x; return { ...x, ...row } as Row; } return x; }));
      const { id, ...rest } = row;
      const { data, error } = await c.from(table).update(rest as Record<string, unknown>).eq('id', id).select().single();
      if (error) { if (before) set((xs) => xs.map((x) => (x.id === id ? before! : x))); toast('Không lưu được: ' + error.message); return null; }
      return data as T;
    }
    const { data, error } = await c.from(table).insert({ ...row, workspace_id: wsId, created_by: uid }).select().single();
    if (error) { toast('Không lưu được: ' + error.message); return null; }
    set((xs) => xs.some((x) => x.id === (data as Row).id) ? xs : [...xs, data as Row]);
    return data as T;
  }, [setters, session, wsId, toast]);

  const remove = useCallback(async (table: Table, id: string) => {
    const c = sb(); const set = setters[table];
    let before: Row | undefined;
    set((xs) => xs.filter((x) => { if (x.id === id) { before = x; return false; } return true; }));
    const { error } = await c.from(table).delete().eq('id', id);
    if (error) { if (before) set((xs) => [...xs, before!]); toast('Không xóa được: ' + error.message); }
  }, [setters, toast]);

  const removeMany = useCallback(async (table: Table, ids: string[]) => {
    const c = sb(); let deleted: string[] = [];
    for (let i = 0; i < ids.length; i += 200) {
      const { data, error } = await c.from(table).delete().in('id', ids.slice(i, i + 200)).select('id');
      if (error) { toast('Không xóa được: ' + error.message); break; }
      deleted = deleted.concat((data || []).map((x: { id: string }) => x.id));
    }
    const gone = new Set(deleted);
    setters[table]((xs) => xs.filter((x) => !gone.has(x.id)));
    return { deleted: deleted.length, failed: ids.length - deleted.length };
  }, [setters, toast]);

  const saveProfile = useCallback(async (p: Partial<Profile>) => {
    if (!session) return;
    const { data, error } = await sb().from('profiles').update(p).eq('id', session.user.id).select().single();
    if (error) { toast(error.message.includes('duplicate') ? 'Đường dẫn portfolio đã có người dùng' : 'Không lưu được: ' + error.message); return; }
    setProfile(data as Profile); toast('Đã lưu hồ sơ');
    reloadTeam();
  }, [session, toast, reloadTeam]);

  const saveWs = useCallback(async (p: Partial<Workspace>) => {
    if (!wsId) return;
    const { data, error } = await sb().from('workspaces').update(p).eq('id', wsId).select().single();
    if (error) { toast('Không lưu được: ' + error.message); return; }
    setWorkspaces((xs) => xs.map((w) => (w.id === wsId ? (data as Workspace) : w))); toast('Đã lưu');
  }, [wsId, toast]);

  const createWs = useCallback(async (name: string) => {
    const { data, error } = await sb().rpc('create_workspace', { ws_name: name });
    if (error) { toast('Không tạo được: ' + error.message); return; }
    await loadWorkspaces(); setWsId(data as string); toast('Đã tạo không gian mới');
  }, [loadWorkspaces, toast]);

  const ws = workspaces.find((w) => w.id === wsId) || null;
  const role = wsId ? roles[wsId] || null : null;
  const names = useMemo(() => {
    const o: Record<string, string> = {};
    members.forEach((m) => { o[m.user_id] = m.profile?.full_name || m.profile?.email || 'Thành viên'; });
    if (profile) o[profile.id] = profile.full_name || profile.email || 'Tôi';
    return o;
  }, [members, profile]);

  const value: Ctx = {
    ready, session, profile, workspaces, ws, role, members, invites, projects, tasks, goals, names,
    switchWs: (id) => { setReady(false); setWsId(id); }, createWs, save, remove, removeMany, saveProfile, saveWs, reloadTeam, toast,
    can: (min) => !!role && rank[role] >= rank[min],
    signOut: async () => { await sb().auth.signOut(); },
  };
  return (
    <C.Provider value={value}>
      {children}
      {t && (
        <div className="toast" role="status">
          <span>{t.msg}</span>
          {t.undo && <button type="button" onClick={() => { t.undo!(); setT(null); }}>Hoàn tác</button>}
        </div>
      )}
    </C.Provider>
  );
}
