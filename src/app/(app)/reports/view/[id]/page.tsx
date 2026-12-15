'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ChevronLeft, FileDown, Printer } from 'lucide-react';
import { ReportDocument } from '@/components/report-doc';
import { useData } from '@/components/data';
import { sb } from '@/lib/supabase';
import type { ReportModel } from '@/lib/report';
import { downloadBlob, reportToDocx } from '@/lib/docx';

export default function ViewReport() {
  const { id } = useParams<{ id: string }>(); const { toast } = useData();
  const [m, setM] = useState<ReportModel | null | undefined>(undefined);
  useEffect(() => { sb().from('reports').select('snapshot').eq('id', id).maybeSingle().then(({ data }) => setM((data?.snapshot as ReportModel) || null)); }, [id]);
  const name = m ? `${m.header.title} - ${m.period.label.replace(/[\/:]/g, '-')}` : '';
  return (
    <>
      <div className="pagehead noprint">
        <Link href="/reports/history" className="btn ghost sm"><ChevronLeft size={16} />Lịch sử báo cáo</Link>
        {m && <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn pri" onClick={() => { const t = document.title; document.title = name; window.print(); setTimeout(() => { document.title = t; }, 500); }}><Printer size={18} />In / Xuất PDF</button>
          <button type="button" className="btn" onClick={async () => { try { downloadBlob(await reportToDocx(m), name + '.docx'); } catch { toast('Không tạo được Word'); } }}><FileDown size={18} />Xuất Word</button>
        </div>}
      </div>
      {m === undefined ? <p className="mute">Đang tải…</p> : m === null ? <p className="mute">Không tìm thấy báo cáo.</p> : <div className="desk"><ReportDocument m={m} /></div>}
    </>
  );
}
