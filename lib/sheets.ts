import raw from "../data/source/sheets1914.json";
/** أطلس مصلحة المساحة 1:50000 (لوحات 1906–1919): كل لوحة ربع درجة طولًا وخُمس درجة عرضًا. الكسور هي موضع الإطار الداخلي داخل الصورة، مقيسًا من الصورة نفسها. */
export interface Sheet { n: number; id: string; url: string; bounds: [[number, number], [number, number]]; cell: [number, number]; clip: string }
// تحويل تقريبي من مرجع مصر 1907 إلى WGS84 عند دلتا النيل (الانزياحات المنشورة ‎−130، 110، ‎−13 م)
const DX = 0.0017, DY = 0.0002;
export const page1914 = (id: string) => `https://archive.org/details/${id}`;
export const SHEETS: Sheet[] = (raw as (number | string)[][]).filter((r) => r.length === 9).map((r) => { const [n, id, f, w, s, l, rr, t, b] = r as [number, string, string, number, number, number, number, number, number]; const kx = 0.25 / (rr - l), ky = 0.2 / (b - t), west = w - l * kx + DX, north = s + 0.2 + t * ky + DY; const p = (x: number) => `${(x * 100).toFixed(2)}%`; return { n, id, url: `https://archive.org/download/${id}/${f}.jpg`, cell: [w + DX, s + DY], bounds: [[north - ky, west], [north, west + kx]], clip: `inset(${p(t)} ${p(1 - rr)} ${p(1 - b)} ${p(l)})` }; });
export const sheetAt = (lat: number, lng: number) => SHEETS.find((s) => lng >= s.cell[0] && lng < s.cell[0] + 0.25 && lat >= s.cell[1] && lat < s.cell[1] + 0.2) ?? null;
