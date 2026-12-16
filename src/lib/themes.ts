export interface Theme { id: string; name: string; note: string; swatch: string[] }
export const THEMES: Theme[] = [
  { id: 'navy', name: 'Navy Đêm', note: 'Xanh navy đậm trên nền trắng. Nghiêm túc, đáng tin cậy, chuẩn mực tài chính – ngân hàng.', swatch: ['#1d3f8f', '#3b63c4', '#eef2fa', '#ffffff'] },
  { id: 'royal', name: 'Xanh Hoàng gia', note: 'Xanh dương rực vừa phải. Năng động, công nghệ, kiểu phần mềm SaaS quốc tế.', swatch: ['#2f5bea', '#5b82f5', '#eef2ff', '#ffffff'] },
  { id: 'emerald', name: 'Ngọc lục bảo', note: 'Xanh ngọc sâu. Sang, điềm tĩnh, gợi cảm giác bền vững và phát triển.', swatch: ['#0f7b5f', '#2fa883', '#e8f5f0', '#ffffff'] },
  { id: 'teal', name: 'Xanh mòng két', note: 'Xanh pha lục lam. Tươi, hiện đại, dễ chịu khi nhìn lâu.', swatch: ['#0e7c86', '#2ba3ad', '#e6f4f5', '#ffffff'] },
  { id: 'indigo', name: 'Chàm Indigo', note: 'Xanh tím chàm. Sáng tạo, trẻ trung, giống ClickUp và Linear.', swatch: ['#4f46e5', '#7c74f0', '#eef0ff', '#ffffff'] },
  { id: 'plum', name: 'Tím mận', note: 'Tím mận trầm. Quý phái, tinh tế, khác biệt.', swatch: ['#7a2e6b', '#a5508f', '#f7ecf4', '#ffffff'] },
  { id: 'burgundy', name: 'Đỏ rượu vang', note: 'Đỏ vang sẫm. Sang trọng, quyền lực, hợp báo cáo cấp cao.', swatch: ['#8e1b3a', '#b8405e', '#fbedf1', '#ffffff'] },
  { id: 'mono', name: 'Đen trắng tối giản', note: 'Chỉ đen, trắng, xám. Tối giản kiểu Apple và Notion, nội dung là chính.', swatch: ['#111111', '#4a4a4a', '#f1f1f1', '#ffffff'] },
  { id: 'slate', name: 'Xám xanh Slate', note: 'Xám pha xanh. Trung tính, chuyên nghiệp, rất thoáng mắt.', swatch: ['#475569', '#64748b', '#f1f4f7', '#ffffff'] },
  { id: 'ocean', name: 'Xanh da trời', note: 'Xanh trời trong. Nhẹ nhàng, sạch sẽ, mở rộng cảm giác không gian.', swatch: ['#0369a1', '#0ea5e9', '#e9f5fc', '#ffffff'] },
];
export const DEFAULT_THEME = 'navy';
export const themeScript = `try{var t=localStorage.getItem('theme');var ok=${JSON.stringify(THEMES.map((t) => t.id))};document.documentElement.dataset.theme=ok.indexOf(t)>-1?t:'${DEFAULT_THEME}'}catch(e){}`;

/** Màu nhấn của bảng màu đang dùng, dạng hex, để vẽ biểu đồ và xuất Word. */
export function accent(): { a: string; a2: string; tint: string } {
  const fb = { a: '#1d3f8f', a2: '#16306d', tint: '#eef2fa' };
  if (typeof window === 'undefined') return fb;
  const t = THEMES.find((x) => x.id === document.documentElement.dataset.theme);
  return t ? { a: t.swatch[0], a2: t.swatch[0], tint: t.swatch[2] } : fb;
}
