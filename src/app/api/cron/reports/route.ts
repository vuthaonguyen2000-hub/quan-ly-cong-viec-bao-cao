import { createClient } from '@supabase/supabase-js';
import { buildReport, SECS, type SecKey } from '@/lib/report';
import { neighbour, period, today, type PeriodType } from '@/lib/dates';
import type { Goal, Profile, Project, Schedule, Task, Workspace } from '@/lib/types';

// Chạy mỗi ngày (xem vercel.json). Với mỗi lịch đang bật, nếu kỳ vừa kết thúc chưa có báo cáo thì lập và lưu.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return new Response('Unauthorized', { status: 401 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return Response.json({ error: 'Thiếu SUPABASE_SERVICE_ROLE_KEY' }, { status: 500 });
  const db = createClient(url, key, { auth: { persistSession: false } });
  const { data: schedules } = await db.from('report_schedules').select('*').eq('enabled', true);
  const done: string[] = [];
  for (const s of (schedules || []) as Schedule[]) {
    const P = neighbour(period(s.period_type as PeriodType, today()), -1);
    if (s.last_period_start === P.s) continue;
    const [{ data: ws }, { data: pf }, { data: tasks }, { data: projects }, { data: goals }, { data: mem }] = await Promise.all([
      db.from('workspaces').select('*').eq('id', s.workspace_id).single(),
      db.from('profiles').select('*').eq('id', s.user_id).single(),
      db.from('tasks').select('*').eq('workspace_id', s.workspace_id).limit(10000),
      db.from('projects').select('*').eq('workspace_id', s.workspace_id),
      db.from('goals').select('*').eq('workspace_id', s.workspace_id),
      db.from('workspace_members').select('user_id').eq('workspace_id', s.workspace_id),
    ]);
    const ids = (mem || []).map((m) => m.user_id);
    const { data: pfs } = await db.from('profiles').select('id, full_name, email').in('id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000']);
    const names = Object.fromEntries((pfs || []).map((x) => [x.id, x.full_name || x.email || '']));
    const m = buildReport(
      { type: s.period_type as PeriodType, anchor: P.s, projectId: 'all', userId: s.scope === 'mine' ? s.user_id : 'all', style: 'formal', secs: Object.keys(SECS) as SecKey[] },
      { tasks: (tasks || []) as Task[], projects: (projects || []) as Project[], goals: (goals || []) as Goal[], workspace: ws as Workspace, profile: pf as Profile, names },
    );
    const { data: rep, error } = await db.from('reports').insert({
      workspace_id: s.workspace_id, period_type: s.period_type, period_start: P.s, period_end: P.e, scope_user_id: s.scope === 'mine' ? s.user_id : null,
      title: `${m.header.title} – ${m.period.label}`, summary: m.summary, style: 'formal', snapshot: m, status: 'final', auto: true, created_by: s.user_id,
    }).select('id').single();
    if (error) continue;
    await db.from('report_schedules').update({ last_period_start: P.s }).eq('id', s.id);
    done.push(rep.id);
    const resend = process.env.RESEND_API_KEY, from = process.env.REPORT_EMAIL_FROM, app = process.env.APP_URL;
    if (resend && from && app && s.email) {
      const link = `${app.replace(/\/$/, '')}/reports/view/${rep.id}`;
      await fetch('https://api.resend.com/emails', {
        method: 'POST', headers: { Authorization: `Bearer ${resend}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [s.email], subject: `${m.header.title} – ${m.period.label}`,
          html: `<p>Báo cáo ${m.period.label} đã được lập tự động: ${m.k.done} việc hoàn thành, ${m.k.doing} việc đang triển khai, ${m.k.late} việc trễ hạn.</p><p><a href="${link}">Mở báo cáo</a> để xem, in PDF hoặc tải Word.</p>` }),
      }).catch(() => {});
    }
  }
  return Response.json({ created: done.length });
}
