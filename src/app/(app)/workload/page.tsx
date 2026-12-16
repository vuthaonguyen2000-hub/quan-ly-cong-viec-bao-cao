'use client';
import { useState } from 'react';
import { useData } from '@/components/data';
import { Avatar, Empty } from '@/components/ui';
import { addDays, period, today } from '@/lib/dates';
import { isLate } from '@/lib/report';
import { ROLE } from '@/lib/types';

export default function Workload() {
  const { tasks, members, names } = useData();
  const [cap, setCap] = useState(8);
  const t0 = today(), mo = period('month', t0), wkEnd = addDays(t0, 6);
  const rows = members.map((m) => {
    const mine = tasks.filter((t) => t.assignee_id === m.user_id);
    const open = mine.filter((t) => t.status !== 'done');
    return {
      id: m.user_id, name: names[m.user_id] || m.profile?.email || 'Thành viên', role: ROLE[m.role],
      open: open.length, doing: open.filter((t) => t.status === 'doing').length, late: open.filter((t) => isLate(t)).length,
      week: open.filter((t) => t.due_date && t.due_date >= t0 && t.due_date <= wkEnd).length,
      hours: open.reduce((s, t) => s + (Number(t.hours) || 0) * (1 - (t.progress || 0) / 100), 0),
      done: mine.filter((t) => t.status === 'done' && t.done_date && t.done_date >= mo.s && t.done_date <= mo.e).length,
    };
  }).sort((a, b) => b.open - a.open);
  const unassigned = tasks.filter((t) => t.status !== 'done' && !t.assignee_id).length;
  return (
    <>
      <div className="pagehead">
        <div><h1>Khối lượng việc</h1><p>Ai đang gánh bao nhiêu việc, ai quá tải, ai còn trống, để giao việc cho cân. Số giờ còn lại tính từ giờ dự kiến nhân phần chưa xong.</p></div>
        <label className="field" style={{ width: 200 }}>Ngưỡng quá tải (việc đang mở)<input type="number" min={1} value={cap} onChange={(e) => setCap(Math.max(1, +e.target.value || 1))} /></label>
      </div>
      {!rows.length ? <Empty title="Chưa có thành viên" text="Mời đồng nghiệp ở trang Cài đặt & nhóm." /> : <>
        <div className="scroll"><table className="list stack">
          <thead><tr><th>Thành viên</th><th>Mức tải</th><th>Đang mở</th><th>Đang làm</th><th>Quá hạn</th><th>Hạn 7 ngày tới</th><th>Giờ còn lại</th><th>Xong tháng này</th></tr></thead>
          <tbody>{rows.map((r) => { const pct = Math.round((r.open / cap) * 100), c = pct > 100 ? 'var(--red)' : pct > 75 ? 'var(--gold)' : 'var(--green)'; return (
            <tr key={r.id}>
              <td style={{ minWidth: 220 }}><span style={{ display: 'inline-flex', gap: 10, alignItems: 'center' }}><Avatar name={r.name} /><span><b style={{ fontWeight: 600 }}>{r.name}</b><br /><span className="small mute">{r.role}</span></span></span></td>
              <td style={{ minWidth: 160 }}><div className="bar"><b style={{ width: `${Math.min(100, pct)}%`, background: c }} /></div><span className="small" style={{ color: c, fontWeight: 600 }}>{pct > 100 ? 'Quá tải' : pct > 75 ? 'Gần đầy' : 'Còn trống'} · {pct}%</span></td>
              <td><b>{r.open}</b></td><td>{r.doing}</td><td style={{ color: r.late ? 'var(--red)' : undefined, fontWeight: r.late ? 600 : undefined }}>{r.late}</td>
              <td>{r.week}</td><td>{Math.round(r.hours * 10) / 10} giờ</td><td>{r.done}</td>
            </tr>); })}</tbody>
        </table></div>
        {unassigned > 0 && <p className="small mute" style={{ marginTop: 12 }}>Còn {unassigned} việc đang mở chưa giao cho ai.</p>}
      </>}
    </>
  );
}
