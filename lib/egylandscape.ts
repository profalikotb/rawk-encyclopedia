import type { Attestation, Place, PlaceName } from "./types";
/** محوّل جدول EGYLandscape (ToponymsTable / UnlocatedPlacesTable) — فاصل «;» وحقول مصادر بلاحقة _IM _NB _ID _IG _S50 _Ramzī. */
const SRC: [string, string, string, string][] = [["IM", "mammati", "salahi", "ا م"], ["NB", "nabulusi", "nabulusi-642", "ن ب"], ["ID", "duqmaq", "duqmaq", "ا د"], ["IG", "tuhfa", "mamluk-880", "ا ج"], ["S50", "egylandscape", "modern", "خ ٥٠"], ["Ramzī", "ramzi", "modern", "رمزي"]];
/** يفك «حلوان (ا م، ا د)، حلوان البلد (رمزي)» إلى قيمة لكل رمز مصدر. */
export function splitBySource(cell: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of cell.matchAll(/([^()،,][^()]*?)\s*\(([^()]*)\)/g)) for (const code of m[2].split(/[،,]/)) { const c = code.replace(/[\u200e\u200f]/g, "").trim(); if (c) out[c] = m[1].replace(/^[\s،,]+/, "").trim(); }
  return out;
}
export function pageFor(list: string, code: string): string | null {
  const part = list.split(";").map((s) => s.trim()).find((s) => s.startsWith(code));
  return part ? /(?:vol\.\s*\S+,?\s*)?pp?\.\s*[\d\-–, ]+/.exec(part)?.[0].trim().replace(/,$/, "") ?? null : null;
}
export function fromEgyLandscape(r: Record<string, string>, unlocated = false, point?: [number, number]): { place: Place; attestations: Attestation[] } | null {
  const pid = r.PlaceID?.trim(); if (!pid) return null;
  const byAr = splitBySource(r.PNameAR ?? ""), prov = splitBySource(r.ProvinceAR ?? ""), dist = splitBySource(r.DistrictAR ?? "");
  const nameOf = (code: string, ar: string) => r[`NameAR_${code}`]?.trim() || byAr[ar] || null;
  const names: PlaceName[] = [];
  const add = (name: string | null, kind: PlaceName["kind"], source_id: string, ref?: string) => { if (name && !names.some((n) => n.name === name && n.source_id === source_id)) names.push({ name, kind, source_id, ref }); };
  const id = `egl-${pid}`; const attestations: Attestation[] = [];
  for (const [code, source_id, era_id, ar] of SRC) {
    const nm = nameOf(code, ar); if (!nm) continue;
    const page = pageFor(r.SourcesList ?? "", code);
    add(nm, code === "S50" || code === "Ramzī" ? "modern" : "principal", source_id, page ?? undefined);
    if (!era_id || code === "Ramzī") continue;
    const province = prov[ar] ?? null;
    attestations.push({ id: `${id}-${code}`, place_id: id, era_id, year_ce: code === "S50" ? 1913 : null, source_id, page, province: province && province !== "لا يوجد" ? province : null, feddan: null, rizaq: null, ibra: null, ibra_note: null, kharaj: null, population: null, holder: null, tenure: [], text: null, raw_text: null, variants: [], uncertain: [], note: `عبر EGYLandscape، PlaceID ${pid}`, scan_url: null, url: null, verification: "academic" });
  }
  for (const [code, name] of Object.entries(splitBySource(r.ANameAR ?? ""))) add(name, "alternative", SRC.find((s) => s[3] === code)?.[1] ?? "egylandscape");
  const modern = nameOf("Ramzī", "رمزي") ?? nameOf("S50", "خ ٥٠"); const name = names[0]?.name ?? modern; if (!name) return null;
  return { place: { id, name: modern ?? name, name_current: modern, governorate: null, markaz: null, status: unlocated ? "unlocated" : "undetermined", lat: point?.[1] ?? null, lng: point?.[0] ?? null, location_confidence: point ? "probable" : null, location_source_id: point ? "egylandscape" : null, latin: r.PNameTrans?.trim() || null, parts: [], names, candidates: [],
    notes: [dist["رمزي"] && `المركز عند رمزي: ${dist["رمزي"]}`, r.Note?.trim() && `ملاحظة المصدر (${r.Author || "EGYLandscape"}): ${r.Note.trim()}`].filter(Boolean).join("\n") || null, review_state: "pending", external_id: pid }, attestations };
}
