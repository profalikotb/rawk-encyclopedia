// البيانات تُخزّن بلا الحقول الفارغة لتقليل الحجم، وتُستكمل هنا.
const P = { name_current: null, governorate: null, markaz: null, status: "undetermined", lat: null, lng: null, location_confidence: null, location_source_id: null, latin: null, parts: [], names: [], candidates: [], notes: null, review_state: "approved", external_id: null };
const A = { year_ce: null, page: null, province: null, feddan: null, rizaq: null, ibra: null, ibra_note: null, kharaj: null, population: null, holder: null, tenure: [], text: null, raw_text: null, variants: [], uncertain: [], note: null, scan_url: null, url: null, verification: "preliminary" };
const F = encodeURIComponent("التحفة_السنية_بأسماء_البلاد_المصرية.pdf");
const R = "02- القاموس الجغرافي للبلاد المصرية -الجزء الثاني";
/** صورة صفحة من نسخة «القاموس الجغرافي» على archive.org (n رقم الصورة في الملف) */
export const ramziScan = (n) => { const q = encodeURIComponent(R); return `https://archive.org/download/RMZ1994AR-5/${q}_jp2.zip/${q}_jp2%2F${q}_${String(n).padStart(4, "0")}.jp2?ext=jpg`; };
/** «@12» اختصار لصورة الصفحة 12 من التحفة السنية */
const full = (o) => (o.scan_url?.[0] === "~" ? { ...o, scan_url: ramziScan(o.scan_url.slice(1)) } : o.scan_url?.[0] === "@" ? { ...o, scan_url: `https://thumb.wikimedia.org/wikisource/ar/thumb/e/ed/${F}/page${o.scan_url.slice(1)}-960px-x.pdf.jpg` } : o);
export const hydrate = (d) => ({ ...d, places: d.places.map((x) => ({ ...P, ...x })), attestations: d.attestations.map((x) => full({ ...A, ...x })), texts: d.texts.map((x) => full({ scan_url: null, level: 0, ...x })) });
export const slim = (o, keep = {}) => Object.fromEntries(Object.entries(o).filter(([k, v]) => k in keep || !(v == null || (Array.isArray(v) && !v.length))));
