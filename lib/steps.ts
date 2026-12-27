import type { Attestation } from "./types";
/** محطات الخريطة الزمنية: كل محطة مصدر أو أكثر، لا سنة نشأة القرية. */
export const STEPS = [
  { t: "572هـ", ce: "1176م", name: "الروك الصلاحي وعصره", src: "قوانين الدواوين لابن مماتي", note: "أقدم قائمة شاملة لدينا. لم يصل سجل الروك نفسه." },
  { t: "642هـ", ce: "1245م", name: "سجل النابلسي", src: "تاريخ الفيوم للنابلسي", note: "يخص إقليم الفيوم وحده، فبقاء غيره رماديًا لا يعني غيابه." },
  { t: "القرن 8هـ", ce: "القرن 14م", name: "الروك الناصري وابن دقماق", src: "ابن دقماق، وما ينقله ابن الجيعان عن سنتي 715هـ و777هـ", note: "كتاب ابن دقماق وصل ناقصًا، فلا يشمل كل الأقاليم." },
  { t: "نحو 880هـ", ce: "1475م", name: "عهد ابن الجيعان", src: "التحفة السنية", note: "قائمة شاملة للوجهين البحري والقبلي." },
  { t: "1913 إلى 1945م", ce: "", name: "خرائط المساحة ومحمد رمزي", src: "خرائط 1:50000 والقاموس الجغرافي", note: "الأحمر قرى عدّها رمزي مندرسة. تاريخ اندثارها غير معروف غالبًا." },
  { t: "2017م", ce: "", name: "تعداد السكان", src: "تعداد 2017", note: "الملون ما رُبط ببطاقته من التعداد. الرمادي لم يُربط بعد، ولا يعني أنه بلا سكان." },
] as const;
const ERA: Record<string, number> = { salahi: 0, "nabulusi-642": 1, nasiri: 2, "mamluk-777": 2, duqmaq: 2, "mamluk-880": 3 };
export const stepOf = (a: Pick<Attestation, "era_id" | "year_ce" | "population">): number | null => ERA[a.era_id] ?? (a.era_id === "modern" ? (a.year_ce === 2017 || a.population != null ? 5 : 4) : null);
export const mask = (l: Attestation[]) => l.reduce((m, a) => { const s = stepOf(a); return s == null ? m : m | (1 << s); }, 0);
/** حالة الموضع عند محطة: null لم يُذكر بعد. */
export type State = "new" | "kept" | "absent" | "gone";
export function stateAt(m: number, s: number, extinct: boolean): State | null {
  if (!(m & ((1 << (s + 1)) - 1))) return null;
  if (extinct && s >= 4) return "gone";
  if (!(m & (1 << s))) return "absent";
  return m & ((1 << s) - 1) ? "kept" : "new";
}
export const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => { const r = Math.PI / 180, h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
