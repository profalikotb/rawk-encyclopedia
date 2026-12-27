// يحوّل ملفات data/source إلى data/generated/dataset.json — المصدر الوحيد للنسخة الثابتة ولبذرة قاعدة البيانات.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { ENTRIES, W } from "../data/source/tuhfa-p06-14.mjs";
import { sources, eras, provinceTotals } from "../data/source/reference.mjs";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const COLLATED = "2026-12-27";
export const scan = (p) => `https://thumb.wikimedia.org/wikisource/ar/thumb/e/ed/${F}/page${p}-960px-x.pdf.jpg`;
const F = encodeURIComponent("التحفة_السنية_بأسماء_البلاد_المصرية.pdf");
const places = [], attestations = [], corrections = [], texts = {};
ENTRIES.forEach((e, idx) => {
  const id = `tuhfa-${String(e.p).padStart(3, "0")}-${String(idx + 1).padStart(3, "0")}`;
  const page = e.pg ?? String(e.p), province = W[e.w];
  const loc = e.loc, cand = e.cand;
  places.push({
    id, name: e.n, name_current: loc ? loc[0] : null,
    governorate: loc ? (e.w === "S" ? "الشرقية" : "القليوبية") : null, markaz: null,
    status: loc ? "continuing" : "undetermined",
    lat: loc ? loc[1] : null, lng: loc ? loc[2] : null,
    location_confidence: loc ? "probable" : null, location_source_id: loc ? "geonames" : null,
    names: [{ name: e.n, kind: "principal", source_id: "tuhfa", ref: `ص ${page}` }, ...(e.a ?? []).map((n) => ({ name: n, kind: "alternative", source_id: "tuhfa", ref: `ص ${page}` }))],
    candidates: cand ? [{ name: cand[0], lat: cand[1], lng: cand[2], basis: "تشابه لفظي في الإقليم نفسه", source_id: "geonames", state: "proposed" }] : [],
    notes: loc ? "المدينة سمّاها النص صراحة قاعدة العمل. الإحداثيات لمركز المدينة الحديثة لا لحدود الناحية القديمة." : null,
    review_state: "approved", external_id: null,
  });
  const variants = (e.v ?? []).map(([field, ms, value]) => ({ field, ms, value }));
  const uncertain = e.u ?? [];
  const mk = (era, o) => {
    const vs = variants.filter((v) => v.field in o && (v.field !== "ibra" || era === "mamluk-777"));
    const has = ["feddan", "rizaq", "ibra", "holder", "ibra_note"].some((k) => o[k] != null);
    if (!has && !uncertain.some((u) => u in o)) return;
    const a = { id: `${id}-${era}`, place_id: id, era_id: era, year_ce: null, source_id: "tuhfa", page, province,
      feddan: null, rizaq: null, ibra: null, ibra_note: null, kharaj: null, population: null, holder: null, tenure: [],
      text: e.t, raw_text: null, variants: vs, uncertain: uncertain.filter((u) => u in o || u === "name"), note: e.note ?? null,
      scan_url: scan(e.p), verification: vs.length ? "conflict" : "preliminary", ...o };
    for (const [field, original, corrected] of e.c ?? []) {
      const late = field === "holder" || (field === "ibra" && e.i2 === Number(corrected));
      const target = field === "feddan" || field === "rizaq" || field === "name" ? "nasiri" : late ? "mamluk-880" : "mamluk-777";
      if (target === era) corrections.push({ id: `${a.id}-${field}`, attestation_id: a.id, field, original, corrected, corrected_on: COLLATED, reference: `صورة طبعة بولاق 1898، ص ${page}`, by_whom: "مقابلة أولية بالصورة (Claude) — تنتظر اعتماد الباحث" });
    }
    attestations.push(a);
  };
  mk("nasiri", { feddan: uncertain.includes("feddan") && e.f == null ? null : e.f ?? null, rizaq: e.r ?? null });
  mk("mamluk-777", { ibra: e.i1 ?? null, holder: e.h1 ?? null });
  mk("mamluk-880", { ibra: e.i2 ?? null, ibra_note: e.n2 ?? null, holder: e.h2 ?? null, tenure: e.x ?? [] });
  (texts[e.p] ??= []).push(`${e.n}: ${e.t}`);
});
// تصحيحات الاسم/المساحة لسجل بلا صف «ناصري» تُربط بأول شهادة متاحة
const dataset = { version: COLLATED, sources, eras, provinceTotals, places, attestations, corrections,
  texts: Object.entries(texts).map(([p, lines]) => ({ id: `tuhfa-${p}`, source_id: "tuhfa", page: +p, content: lines.join("\n"), scan_url: scan(p) })) };
const extra = path.join(root, "data/extra");
if (fs.existsSync(extra)) for (const f of fs.readdirSync(extra).filter((f) => f.endsWith(".json")).sort()) {
  const d = JSON.parse(fs.readFileSync(path.join(extra, f), "utf8"));
  for (const k of ["places", "attestations", "corrections", "texts", "sources"]) if (d[k]) { const ids = new Set(dataset[k].map((x) => x.id)); dataset[k].push(...d[k].filter((x) => !ids.has(x.id))); }
}
const expect = ENTRIES.reduce((s, e) => s + (e.c?.length ?? 0), 0);
if (corrections.length !== expect) throw new Error(`تصويبات مفقودة: ${corrections.length}/${expect}`);
fs.mkdirSync(path.join(root, "data/generated"), { recursive: true });
fs.writeFileSync(path.join(root, "data/generated/dataset.json"), JSON.stringify(dataset));
const sum = (w, k) => ENTRIES.filter((e) => e.w === w).reduce((s, e) => s + (e[k] ?? 0), 0);
console.log(`أماكن ${dataset.places.length} | شهادات ${dataset.attestations.length} | تصويبات ${corrections.length}`);
for (const w of ["D", "Q"]) console.log(W[w], "عدد", ENTRIES.filter((e) => e.w === w).length, "عبرة", sum(w, "i1"), "مساحة", sum(w, "f"));
