export interface Theme { id: string; name: string; note: string; swatch: string[] }
/** Màu chủ đạo kiểu ClickUp: [màu chính, màu đậm, màu nền nhạt, trắng] */
export const THEMES: Theme[] = [
  { id: 'purple', name: 'Tím ClickUp', note: 'Màu đặc trưng của ClickUp, có dải gradient hồng–tím–xanh.', swatch: ['#7b68ee', '#5b4bd1', '#f1effe', '#ffffff'] },
  { id: 'black', name: 'Than chì', note: 'Mặc định của ClickUp: tối giản, chữ và nút màu than chì.', swatch: ['#292d34', '#111317', '#eef0f3', '#ffffff'] },
  { id: 'blue', name: 'Xanh dương', note: 'Tươi, sáng, gần với Google và Microsoft.', swatch: ['#0091ff', '#0070c9', '#e8f4ff', '#ffffff'] },
  { id: 'indigo', name: 'Chàm', note: 'Xanh tím đậm, mạnh và hiện đại.', swatch: ['#4a2fff', '#3a22d6', '#eeebff', '#ffffff'] },
  { id: 'violet', name: 'Tím hoa cà', note: 'Tím magenta, nổi bật, sáng tạo.', swatch: ['#a43cb4', '#86298f', '#f8ecfa', '#ffffff'] },
  { id: 'pink', name: 'Hồng', note: 'Trẻ trung, mềm mại, điểm nhấn rõ.', swatch: ['#e8459b', '#c42a7c', '#fdecf5', '#ffffff'] },
  { id: 'orange', name: 'Cam', note: 'Năng lượng, nhiệt huyết, dễ thấy.', swatch: ['#f76808', '#d14f00', '#fff1e8', '#ffffff'] },
  { id: 'teal', name: 'Xanh mòng két', note: 'Mát mắt, cân bằng, chuyên nghiệp.', swatch: ['#0f9fa6', '#0a7c82', '#e6f6f7', '#ffffff'] },
  { id: 'mint', name: 'Xanh bạc hà', note: 'Tươi mới, gợi tăng trưởng.', swatch: ['#10a36f', '#0a8257', '#e7f7f0', '#ffffff'] },
];
export const DEFAULT_THEME = 'purple';
export const themeScript = `try{var t=localStorage.getItem('theme');var ok=${JSON.stringify(THEMES.map((t) => t.id))};document.documentElement.dataset.theme=ok.indexOf(t)>-1?t:'${DEFAULT_THEME}'}catch(e){}`;

/** Bảng màu phụ nhiều màu kiểu ClickUp, dùng cho biểu đồ và dự án. */
export const MULTI = ['#4194f6', '#fc6d7b', '#078d3b', '#f76808', '#a43cb4', '#12b5cb', '#7b68ee', '#87909e'];

/** Màu của bảng màu đang dùng, dạng hex, để vẽ biểu đồ và xuất Word (không đọc được biến CSS). */
export function accent(): { a: string; a2: string; tint: string; series: string[] } {
  const t = (typeof window !== 'undefined' && THEMES.find((x) => x.id === document.documentElement.dataset.theme)) || THEMES[0];
  const [a, a2, tint] = t.swatch;
  return { a, a2, tint, series: [a, ...MULTI.filter((c) => c.toLowerCase() !== a.toLowerCase())] };
}
