import { accent } from './themes';
import {
  AlignmentType, BorderStyle, Document, ImageRun, Packer, PageBreak, Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, WidthType,
} from 'docx';
import { ROMAN, fmtNum, type ReportModel } from './report';
import { lcFirst, lines, pad, vn } from './dates';
import { delta } from '@/components/report-doc';

async function svgToPng(id: string, w: number, h: number): Promise<Uint8Array | null> {
  try {
    const el = document.getElementById(id); if (!el) return null;
    const xml = new XMLSerializer().serializeToString(el);
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml); });
    const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
    const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    const b: Blob | null = await new Promise((r) => c.toBlob(r, 'image/png'));
    return b ? new Uint8Array(await b.arrayBuffer()) : null;
  } catch { return null; }
}

export async function reportToDocx(m: ReportModel): Promise<Blob> {
  const formal = m.style === 'formal';
  const F = formal ? 'Times New Roman' : 'SVN-Gilroy';
  const on = (k: string) => m.secs.includes(k as never);
  const C = AlignmentType.CENTER, J = AlignmentType.JUSTIFIED;
  type RO = { b?: boolean; i?: boolean; sz?: number; c?: string };
  const tr = (text: unknown, o: RO = {}) => new TextRun({ text: String(text ?? ''), bold: o.b, italics: o.i, size: o.sz || 26, font: F, color: o.c });
  type PO = { al?: (typeof AlignmentType)[keyof typeof AlignmentType]; after?: number; before?: number; ind?: boolean; bullet?: boolean; keep?: boolean };
  const P = (runs: TextRun | TextRun[] | string, o: PO & RO = {}) => new Paragraph({
    alignment: o.al, keepNext: o.keep, spacing: { after: o.after ?? 100, before: o.before ?? 0, line: 300 },
    indent: o.ind ? { firstLine: 567 } : o.bullet ? { left: 360, hanging: 360 } : undefined,
    children: (Array.isArray(runs) ? runs : [runs]).map((r) => (typeof r === 'string' ? tr(r, o) : r)),
  });
  const nb = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const nob = { top: nb, bottom: nb, left: nb, right: nb, insideHorizontal: nb, insideVertical: nb };
  const AC = accent(); const hx = (c: string) => c.replace('#', '').toUpperCase(); const head = formal ? 'EEF0F3' : hx(AC.a);
  const cell = (t: unknown, o: { b?: boolean; h?: boolean; al?: PO['al']; w?: number; span?: number; fill?: string } = {}) => new TableCell({
    children: [P(tr(t, { b: o.b, sz: 24 }), { after: 40, al: o.al })], columnSpan: o.span,
    shading: o.h || o.fill ? { type: ShadingType.CLEAR, fill: o.fill || head, color: 'auto' } : undefined,
    width: o.w ? { size: o.w, type: WidthType.PERCENTAGE } : undefined,
  });
  const table = (hd: string[], ws: number[], rows: TableRow[]) => new Table({ width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({ tableHeader: true, children: hd.map((h, i) => cell(h, { b: true, h: true, al: C, w: ws[i] })) }), ...rows] });
  const ch: (Paragraph | Table)[] = []; let n = 0;
  const H = (t: string) => ch.push(P(tr(`${ROMAN[n++]}. ${formal ? t.toUpperCase() : t}`, { b: true, c: formal ? undefined : hx(AC.a2) }), { before: 240, after: 100, keep: true }));
  const note = (t: string) => ch.push(P(tr(t, { i: true }), { ind: true }));
  const bullet = (bold: string, rest: string) => ch.push(P([tr('–  '), ...(bold ? [tr(bold, { b: true })] : []), tr(rest)], { bullet: true, al: J }));
  const d = new Date(m.generatedAt);
  const h = m.header;

  if (on('cover')) {
    if (h.parent) ch.push(P(tr(h.parent.toUpperCase()), { al: C, after: 0 }));
    ch.push(P(tr((h.unit || '').toUpperCase(), { b: true }), { al: C, after: 2400 }));
    ch.push(P(tr('BÁO CÁO', { b: true, c: formal ? undefined : hx(AC.a2), sz: 28 }), { al: C, after: 120 }));
    ch.push(P(tr(h.title.toUpperCase(), { b: true, sz: 44 }), { al: C, after: 240 }));
    ch.push(P(tr(m.period.label, { b: true, sz: 32 }), { al: C, after: 120 }));
    if (h.scope) ch.push(P(tr(h.scope), { al: C, after: 120 }));
    ch.push(P(tr('Kính gửi: ' + h.recipient), { al: C, before: 1600, after: 80 }));
    if (h.author) ch.push(P(tr('Người báo cáo: ' + h.author + (h.position ? ' – ' + h.position : '')), { al: C, after: 2400 }));
    ch.push(P(tr(`${h.place ? h.place + ', ' : ''}tháng ${pad(d.getMonth() + 1)} năm ${d.getFullYear()}`, { i: true }), { al: C }));
    ch.push(new Paragraph({ children: [new PageBreak()] }));
  }

  ch.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders: nob, rows: [new TableRow({ children: [
    new TableCell({ borders: nob, width: { size: 45, type: WidthType.PERCENTAGE }, children: [...(h.parent ? [P(tr(h.parent.toUpperCase(), { sz: 24 }), { al: C, after: 0 })] : []), P(tr((h.unit || 'Đơn vị công tác').toUpperCase(), { b: true, sz: 24 }), { al: C, after: 0 }), P(tr('―――――', { sz: 20 }), { al: C, after: 0 })] }),
    new TableCell({ borders: nob, width: { size: 55, type: WidthType.PERCENTAGE }, children: [P(tr(`${h.place ? h.place + ', ' : ''}ngày ${pad(d.getDate())} tháng ${pad(d.getMonth() + 1)} năm ${d.getFullYear()}`, { i: true, sz: 24 }), { al: C, before: 200 })] }),
  ] })] }));
  ch.push(P(tr(h.title.toUpperCase(), { b: true, sz: 30 }), { al: C, before: 360, after: 40 }));
  ch.push(P(tr(m.period.label, { b: true }), { al: C, after: h.scope ? 40 : 160 }));
  if (h.scope) ch.push(P(tr(h.scope), { al: C, after: 160 }));
  ch.push(P(tr('Kính gửi: ' + h.recipient), { al: C, after: 240 }));

  if (on('kpi')) {
    H('Tổng quan kết quả');
    ch.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [new TableRow({ children: ([[m.k.done, 'Việc hoàn thành'], [m.k.doing, 'Đang triển khai'], [m.k.late, 'Trễ hạn'], [m.k.rate === null ? '–' : m.k.rate + '%', 'Đúng hạn']] as [unknown, string][]).map(([v, l]) =>
      new TableCell({ width: { size: 25, type: WidthType.PERCENTAGE }, shading: formal ? undefined : { type: ShadingType.CLEAR, fill: hx(AC.tint), color: 'auto' }, children: [P(tr(v, { b: true, sz: 36 }), { al: C, after: 0, before: 80 }), P(tr(l, { sz: 22 }), { al: C, after: 80 })] })) })] }));
    ch.push(P('', { after: 60 }));
    lines(m.summary).forEach((x) => ch.push(P(x, { ind: true, al: J })));
  }
  if (on('cmp')) {
    H('So sánh với kỳ trước');
    const rows = ([['Số việc hoàn thành', m.pst.done, m.cur.done, ''], ['Số việc đến hạn trong kỳ', m.pst.due, m.cur.due, ''], ['Tỷ lệ đúng hạn (%)', m.pst.ontime, m.cur.ontime, ' điểm %'], ['Số giờ làm việc', m.pst.hours, m.cur.hours, ' giờ']] as [string, number | null, number | null, string][])
      .map(([l, a, b, u]) => new TableRow({ children: [cell(l), cell(a === null ? '–' : fmtNum(a), { al: C }), cell(b === null ? '–' : fmtNum(b), { al: C, b: true }), cell(delta(b, a, u), { al: C })] }));
    ch.push(table(['Chỉ số', m.prev.label, m.period.label, 'Thay đổi'], [40, 20, 20, 20], rows));
  }
  if (on('chart')) {
    const [a, b] = await Promise.all([svgToPng('rep-donut', 320, 190), svgToPng('rep-bars', 420, 190)]);
    if (a || b) {
      H('Biểu đồ');
      const img = (data: Uint8Array | null, w: number, hh: number, cap: string) => new TableCell({ borders: nob, children: data ? [new Paragraph({ alignment: C, children: [new ImageRun({ type: 'png', data, transformation: { width: w, height: hh } })] }), P(tr(cap, { i: true, sz: 20 }), { al: C })] : [P('')] });
      ch.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders: nob, rows: [new TableRow({ children: [img(a, 250, 148, 'Cơ cấu công việc trong kỳ'), img(b, 330, 150, 'Số việc hoàn thành theo ' + m.bucketUnit)] })] }));
    }
  }
  if (on('prog') && m.projects.length) {
    H('Tiến độ các dự án');
    ch.push(table(['Dự án', 'Trạng thái', 'Tiến độ'], [60, 22, 18], m.projects.map((p) => new TableRow({ children: [cell(p.name), cell(p.status, { al: C }), cell(p.progress + '%', { al: C })] }))));
  }
  if (on('goals') && m.goals.length) {
    H('Kết quả thực hiện chỉ tiêu');
    ch.push(table(['TT', 'Chỉ tiêu', 'Kế hoạch', 'Thực hiện', 'Tỷ lệ', 'Đánh giá'], [6, 38, 14, 14, 12, 16], m.goals.map((g, i) => new TableRow({ children: [cell(i + 1, { al: C }), cell(g.name + (g.unit ? ` (${g.unit})` : '')), cell(fmtNum(g.target), { al: C }), cell(fmtNum(g.actual), { al: C }), cell(g.pct + '%', { al: C }), cell(g.verdict, { al: C, b: true })] }))));
  }
  if (on('done')) {
    H('Kết quả đạt được');
    if (!m.done.length) note('Không có công việc hoàn thành trong kỳ.');
    else {
      const g: Record<string, ReportModel['done']> = {}; m.done.forEach((t) => (g[t.group] = g[t.group] || []).push(t));
      let i = 0; const rows: TableRow[] = [];
      Object.entries(g).forEach(([k, ts]) => { rows.push(new TableRow({ children: [cell(k, { b: true, span: 4, fill: hx(AC.tint) })] })); ts.forEach((t) => rows.push(new TableRow({ children: [cell(++i, { al: C }), cell(t.title + (t.who ? ` (${t.who})` : '')), cell(vn(t.date), { al: C }), cell(t.result)] }))); });
      ch.push(table(['TT', 'Nội dung công việc', 'Hoàn thành', 'Kết quả'], [7, 38, 15, 40], rows));
    }
  }
  if (on('doing')) {
    H('Công việc đang triển khai');
    if (!m.doing.length) note('Không có công việc đang triển khai.');
    else ch.push(table(['TT', 'Nội dung công việc', 'Dự án', 'Tiến độ', 'Hạn'], [7, 40, 25, 12, 16], m.doing.map((t, i) => new TableRow({ children: [cell(i + 1, { al: C }), cell(t.title + (t.late ? ' (trễ hạn)' : '') + (t.who ? ` (${t.who})` : '')), cell(t.project), cell(t.progress + '%', { al: C }), cell(vn(t.due), { al: C })] }))));
  }
  if (on('issue')) { H('Khó khăn, vướng mắc'); if (m.issues.length) m.issues.forEach((x) => bullet(x.title, ' ' + x.text)); else note('Không có khó khăn, vướng mắc đáng kể.'); }
  if (on('plan')) { H('Kế hoạch ' + lcFirst(m.next.label)); if (m.plan.length) m.plan.forEach((x) => bullet('', `${x.text}${x.due ? ' – hạn ' + vn(x.due) : ''}.`)); else note('Chưa có kế hoạch cho kỳ tới.'); }
  if (on('prop') && lines(m.proposals).length) { H('Đề xuất, kiến nghị'); lines(m.proposals).forEach((x) => bullet('', x)); }
  if (on('sig')) ch.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, borders: nob, rows: [new TableRow({ children: [
    new TableCell({ borders: nob, width: { size: 50, type: WidthType.PERCENTAGE }, children: [P('')] }),
    new TableCell({ borders: nob, width: { size: 50, type: WidthType.PERCENTAGE }, children: [P(tr('NGƯỜI BÁO CÁO', { b: true }), { al: C, before: 360, after: 0 }), P(tr('(Ký, ghi rõ họ tên)', { i: true, sz: 22 }), { al: C, after: 1200 }), P(tr(h.author, { b: true }), { al: C, after: 0 }), P(tr(h.position), { al: C })] }),
  ] })] }));

  const doc = new Document({
    creator: h.author || 'Công việc & Báo cáo', title: h.title,
    styles: { default: { document: { run: { font: F, size: 26 } } } },
    sections: [{ properties: { page: { margin: { top: 1134, bottom: 1134, left: 1701, right: 1134 } } }, children: ch }],
  });
  return Packer.toBlob(doc);
}

export function downloadBlob(blob: Blob, name: string) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
