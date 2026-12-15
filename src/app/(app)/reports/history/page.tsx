'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ChevronLeft, Trash2 } from 'lucide-react';
import { useData } from '@/components/data';
import { sb } from '@/lib/supabase';
import { PT, type PeriodType } from '@/lib/dates';
import type { ReportRow } from '@/lib/types';

export default function History() {
  const { ws, names, toast, session, can } = useData();
  const [rows, setRows] = useState<ReportRow[] | null>(null);
  useEffect(() => {
    if (!ws) return;
    sb().from('reports').select('id, title, period_type, period_start, period_end, created_by, created_at, auto, style').eq('workspace_id', ws.id).eq('status', 'final').order('created_at', { ascending: false }).limit(300)
      .then(({ data }) => setRows((data || []) as ReportRow[]));
  }, [ws]);
  async function del(id: string) { const { error } = await sb().from('reports').delete().eq('id', id); if (error) toast('Không xóa được'); else setRows((r) => (r || []).filter((x) => x.id !== id)); }
  return (
    <>
      <Link href="/reports" className="btn ghost sm"><ChevronLeft size={16} />Lập báo cáo</Link>
      <div className="pagehead" style={{ marginTop: 16 }}><div><h1>Lịch sử báo cáo</h1><p>Các bản chính thức đã lưu, kể cả báo cáo tự động theo lịch. Số liệu được giữ nguyên như lúc lưu.</p></div></div>
      {rows === null ? <p className="mute">Đang tải…</p> : !rows.length ? <p className="mute">Chưa có báo cáo nào được lưu. Ở trang Lập báo cáo, bấm “Lưu bản chính thức”.</p> :
        <div className="scroll"><table className="list stack"><thead><tr><th>Báo cáo</th><th>Chu kỳ</th><th>Người lập</th><th>Ngày lưu</th><th /></tr></thead><tbody>
          {rows.map((r) => <tr key={r.id}><td><Link href={`/reports/view/${r.id}`} style={{ fontWeight: 700 }}>{r.title}</Link>{r.auto && <span className="pill" style={{ marginLeft: 8 }}>Tự động</span>}</td><td className="small">{PT[r.period_type as PeriodType] || r.period_type}</td><td className="small">{(r.created_by && names[r.created_by]) || ''}</td><td className="small">{new Date(r.created_at).toLocaleString('vi-VN')}</td>
            <td>{(r.created_by === session?.user.id || can('manager')) && <button type="button" className="iconbtn" aria-label="Xóa" onClick={() => del(r.id)}><Trash2 size={18} /></button>}</td></tr>)}
        </tbody></table></div>}
    </>
  );
}
