import { normalize } from "./arabic";
import type { Attestation, Place } from "./types";
export interface StagedRow { place: Partial<Place> & { name: string }; attestations: Partial<Attestation>[]; warnings: string[] }
export const TARGETS: Record<string, string> = { "": "احفظه كملاحظة", name: "الاسم التاريخي", name_current: "الاسم الحالي", alt: "أسماء بديلة", governorate: "المحافظة", markaz: "المركز", province: "الإقليم القديم", feddan: "المساحة", rizaq: "الرزق", ibra: "العبرة", kharaj: "الخراج المحصّل", population: "السكان", year_ce: "السنة الميلادية", holder: "صاحب الجهة", tenure: "نوع الحيازة", page: "الصفحة", lat: "خط العرض", lng: "خط الطول", note: "ملاحظات", text: "نص المصدر" };
const RULES: [RegExp, string][] = [[/خط العرض|^lat/, "lat"], [/خط الطول|^(lng|lon)/, "lng"], [/بديل|اخري|alias/, "alt"], [/(قديم|تاريخي).*اسم|اسم.*(قديم|تاريخي)|historic/, "name"], [/اسم.*(حالي|حديث)|modern|current/, "name_current"], [/رزق|riza/, "rizaq"], [/مساح|فدان|feddan|area/, "feddan"], [/عبر|ibra/, "ibra"], [/خراج|kharaj/, "kharaj"], [/سكان|تعداد|popul/, "population"], [/محافظ|govern/, "governorate"], [/مركز|markaz|district/, "markaz"], [/اقليم|عمل|كوره|province/, "province"], [/سنه|year/, "year_ce"], [/مقطع|صاحب|holder/, "holder"], [/اقطاع|وقف|حيازه|tenure/, "tenure"], [/صفح|page/, "page"], [/ملاحظ|note/, "note"], [/نص|text/, "text"], [/^(الاسم|اسم|القريه|البلد|الناحيه|name)|اسم/, "name"]];
export function guessMapping(headers: string[]): Record<string, string> {
  const used = new Set<string>(); const out: Record<string, string> = {};
  for (const h of headers) { const k = RULES.find(([re, t]) => re.test(normalize(h)) && !used.has(t))?.[1] ?? ""; if (k) used.add(k); out[h] = k; }
  return out;
}
const NUM = new Set(["feddan", "rizaq", "ibra", "kharaj", "population", "year_ce", "lat", "lng"]);
/** رقم صريح فقط: «نحو 500» و«500-600» لا تتحول إلى رقم بل تُحفظ نصًا مع تحذير. */
export function strictNumber(v: string): number | null {
  const t = v.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/٫/g, ".").replace(/[٬,\s](?=\d{3}(\D|$))/g, "").replace(/(فدان\S*|دينار\S*|نسمة)$/u, "").trim();
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}
export function mapRow(row: Record<string, unknown>, m: Record<string, string>, base: { source_id: string; era_id: string }): StagedRow | null {
  const v: Record<string, any> = {}, warnings: string[] = [], raw: string[] = [], notes: string[] = [];
  for (const [h, cell] of Object.entries(row)) {
    const s = cell == null ? "" : String(cell).trim(); if (!s) continue; raw.push(`${h}: ${s}`);
    const t = m[h]; if (!t) continue;
    if (NUM.has(t)) { const n = strictNumber(s); if (n == null || (n < 0)) warnings.push(`${TARGETS[t]}: «${s}» ليس رقمًا صريحًا`); else v[t] = n; }
    else if (t === "note") notes.push(s); else v[t] = s;
  }
  const name = v.name ?? v.name_current; if (!name) return null;
  if ((v.lat == null) !== (v.lng == null) || (v.lat != null && (v.lat < 21 || v.lat > 32.5 || v.lng < 24 || v.lng > 37.5))) { warnings.push("إحداثيات ناقصة أو خارج مصر"); delete v.lat; delete v.lng; }
  const names = [{ name, kind: "principal" as const, source_id: base.source_id, ref: v.page }, ...(v.name_current && v.name_current !== name ? [{ name: v.name_current, kind: "modern" as const, source_id: base.source_id }] : []), ...String(v.alt ?? "").split(/[،,;؛|/]/).map((x) => x.trim()).filter(Boolean).map((n) => ({ name: n, kind: "alternative" as const, source_id: base.source_id }))];
  return { warnings, place: { name, name_current: v.name_current ?? null, governorate: v.governorate ?? null, markaz: v.markaz ?? null, names, notes: null, ...(v.lat != null ? { lat: v.lat, lng: v.lng, location_source_id: base.source_id, location_confidence: "probable" as const } : {}) },
    attestations: [{ era_id: base.era_id, source_id: base.source_id, year_ce: v.year_ce ?? null, page: v.page ?? null, province: v.province ?? null, feddan: v.feddan ?? null, rizaq: v.rizaq ?? null, ibra: v.ibra ?? null, kharaj: v.kharaj ?? null, population: v.population ?? null, holder: v.holder ?? null, tenure: v.tenure ? String(v.tenure).split(/[،,;]/).map((x) => x.trim()) : [], text: v.text ?? null, note: notes.join("\n") || null, raw_text: raw.join("\n"), verification: "preliminary" }] };
}
