export interface Theme { id: string; name: string; note: string; swatch: string[] }
export const THEMES: Theme[] = [
  { id: 'noir', name: 'Đen huyền & Vàng kim', note: 'Thanh menu đen, điểm nhấn vàng kim. Cổ điển, quyền lực, kiểu thương hiệu cao cấp.', swatch: ['#0e0e10', '#c6a15b', '#f6f5f1', '#ffffff'] },
  { id: 'champagne', name: 'Trắng ngà & Champagne', note: 'Nền ngà ấm, vàng champagne dịu. Thanh lịch, sáng sủa, hợp trình chiếu.', swatch: ['#1f1b16', '#b08d57', '#faf8f4', '#f5ecdc'] },
  { id: 'graphite', name: 'Xám than & Bạch kim', note: 'Menu xám than, vàng nhạt pha bạc. Hiện đại, tiết chế, kiểu tập đoàn quốc tế.', swatch: ['#23272e', '#a88b5a', '#f4f5f6', '#eef0f3'] },
  { id: 'mocha', name: 'Nâu cacao & Vàng đồng', note: 'Menu nâu cacao, vàng đồng. Ấm, sang, cảm giác da thuộc và gỗ quý.', swatch: ['#2e2119', '#b5894b', '#f8f5f0', '#f4e8d4'] },
  { id: 'classic', name: 'Hiện tại', note: 'Bảng màu đang dùng: menu trắng, vàng kim làm điểm nhấn.', swatch: ['#14161a', '#c09033', '#f7f7f5', '#ffffff'] },
];
export const DEFAULT_THEME = 'classic';
export const themeScript = `try{var t=localStorage.getItem('theme');document.documentElement.dataset.theme=t||'${DEFAULT_THEME}'}catch(e){}`;
