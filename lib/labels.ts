import type { Attestation, Place, PlaceStatus, Verification } from "./types";
export const VERIF: Record<Verification, { label: string; long: string; icon: string }> = {
  original: { label: "مقابَل بالأصل", long: "تمت مقابلته بالمصدر الأصلي المصور واعتمده باحث", icon: "✓" },
  academic: { label: "دراسة أكاديمية", long: "منقول من دراسة أكاديمية موثقة", icon: "◆" },
  preliminary: { label: "قراءة أولية", long: "قراءة أولية تحتاج إلى مراجعة", icon: "◷" },
  conflict: { label: "اختلاف", long: "اختلاف بين المصادر أو النسخ", icon: "≠" },
  missing: { label: "غير متاح", long: "البيانات غير متاحة", icon: "○" },
};
export const VERIF_ORDER: Verification[] = ["original", "academic", "preliminary", "conflict", "missing"];
export const STATUS: Record<PlaceStatus, string> = { continuing: "مستمرة", extinct: "مندثرة", unlocated: "غير محددة الموقع", undetermined: "لم يُحسم" };
export const FIELD: Record<string, string> = { feddan: "المساحة (فدان تاريخي)", rizaq: "الرزق (فدان تاريخي)", ibra: "العبرة (دينار جيشي)", kharaj: "الخراج المحصّل", population: "السكان", holder: "صاحب الجهة", name: "الاسم", place: "الربط بالقرية", ibra_note: "العبرة" };
/** أسوأ حالة تحكم على السجل: اختلاف ← أولي ← أكاديمي ← أصل. */
export function placeVerification(atts: Attestation[]): Verification {
  if (!atts.length) return "missing";
  for (const v of ["conflict", "preliminary", "academic", "original"] as const) if (atts.some((a) => a.verification === v)) return v;
  return "missing";
}
export const pageRef = (p: string | null) => (p ? (/^\d/.test(p) ? `ص ${p}` : p) : "");
/** عصور ما قبل العثمانيين: ما خلا «العصر الحديث». */
export const isHistoric = (atts: Attestation[]) => atts.some((a) => a.era_id !== "modern");
export const hasPoint = (p: Place): p is Place & { lat: number; lng: number } => p.lat != null && p.lng != null;
