export interface Theme { id: string; name: string; note: string; swatch: string[] }
/** Bảng màu pastel kẹo ngọt: [màu chính, màu đậm (chữ), màu nền nhạt, màu phụ cho dải chuyển] */
export const THEMES: Theme[] = [
  { id: 'cotton', name: 'Kẹo bông', note: 'Tím oải hương pha hồng và xanh trời, dễ thương và nhiều màu nhất.', swatch: ['#9b7bff', '#6a4fe0', '#f1ecff', '#ff8fc1'] },
  { id: 'strawberry', name: 'Kẹo dâu', note: 'Hồng dâu ngọt ngào, ấm áp và nổi bật.', swatch: ['#ff6fa5', '#d23d78', '#ffe9f2', '#ffb08f'] },
  { id: 'mint', name: 'Kẹo bạc hà', note: 'Xanh bạc hà mát lành, tươi mới.', swatch: ['#2fc59a', '#13845f', '#e2f8f0', '#6cc7ff'] },
  { id: 'peach', name: 'Kẹo đào', note: 'Cam đào dịu, vui tươi và ấm.', swatch: ['#ff8a65', '#cf5a33', '#fff0e9', '#ff7fae'] },
  { id: 'sky', name: 'Bầu trời', note: 'Xanh trời trong, sáng và nhẹ nhàng.', swatch: ['#4fa8f7', '#1f72c4', '#e6f3ff', '#9b7bff'] },
  { id: 'blueberry', name: 'Việt quất', note: 'Xanh tím việt quất, dịu mà vẫn rõ ràng.', swatch: ['#6f7cff', '#4450d8', '#ebedff', '#c77dff'] },
  { id: 'grape', name: 'Kẹo nho', note: 'Tím nho mọng, hơi ngả hồng.', swatch: ['#b86bf0', '#8a3cc4', '#f6ebff', '#ff8fc1'] },
  { id: 'soda', name: 'Soda chanh xanh', note: 'Xanh ngọc lam như soda, sạch và mát.', swatch: ['#22b8c4', '#0f8089', '#e1f7f8', '#7ee0b5'] },
];
export const DEFAULT_THEME = 'cotton';
export const themeScript = `try{var t=localStorage.getItem('theme');var ok=${JSON.stringify(THEMES.map((t) => t.id))};document.documentElement.dataset.theme=ok.indexOf(t)>-1?t:'${DEFAULT_THEME}'}catch(e){}`;

/** Bảng màu kẹo ngọt nhiều màu (đủ đậm để đọc được), dùng cho biểu đồ, dự án và trạng thái. Không dùng sắc vàng. */
export const MULTI = ['#9b7bff', '#ff6fa5', '#2fc59a', '#ff8a65', '#4fa8f7', '#c77dff', '#22b8c4', '#a3a9c2'];

/** Màu của bảng màu đang dùng, dạng hex, để vẽ biểu đồ và xuất Word (không đọc được biến CSS). */
export function accent(): { a: string; a2: string; tint: string; series: string[] } {
  const t = (typeof window !== 'undefined' && THEMES.find((x) => x.id === document.documentElement.dataset.theme)) || THEMES[0];
  const [a, a2, tint] = t.swatch;
  return { a, a2, tint, series: [a, ...MULTI.filter((c) => c.toLowerCase() !== a.toLowerCase())] };
}
