import { levenshtein, nameKey, normalize, similarity } from "./arabic";
import { placeVerification } from "./labels";
import type { Attestation, Dataset, Place, Verification } from "./types";

export interface Filters {
  q?: string; province?: string; governorate?: string; markaz?: string; era?: string; status?: string; verification?: string; tenure?: string;
  minF?: number; maxF?: number; minI?: number; maxI?: number; minP?: number; maxP?: number; located?: string; sort?: string;
}
export interface Hit { place: Place; atts: Attestation[]; verification: Verification; score: number; why: string | null; feddan: number | null; rizaq: number | null; ibra: number | null; population: number | null; province: string | null }
export interface Suggestion { id: string; name: string; score: number }
interface Row { place: Place; atts: Attestation[]; names: { raw: string; key: string; norm: string }[]; admin: string; body: string }
export interface Index { rows: Row[] }

export function buildIndex(d: Dataset): Index {
  const by = new Map<string, Attestation[]>();
  for (const a of d.attestations) { const l = by.get(a.place_id); if (l) l.push(a); else by.set(a.place_id, [a]); }
  const order = new Map(d.eras.map((e) => [e.id, e.sort]));
  return { rows: d.places.map((place) => {
    const atts = (by.get(place.id) ?? []).sort((x, y) => (order.get(x.era_id) ?? 9) - (order.get(y.era_id) ?? 9) || (x.year_ce ?? 0) - (y.year_ce ?? 0));
    const names = [...new Set([place.name, place.name_current, ...place.names.map((n) => n.name)].filter(Boolean) as string[])].map((raw) => ({ raw, key: nameKey(raw), norm: normalize(raw) }));
    return { place, atts, names, admin: normalize([place.governorate, place.markaz, ...atts.map((a) => a.province)].filter(Boolean).join(" ")), body: normalize([...new Set(atts.flatMap((a) => [a.text, a.holder, a.note]))].filter(Boolean).join(" ")) };
  }) };
}
const pick = (atts: Attestation[], k: "feddan" | "rizaq" | "ibra" | "population", era?: string) => atts.find((a) => a[k] != null && (!era || a.era_id === era))?.[k] ?? null;

function score(row: Row, q: string, key: string): [number, string | null] {
  let best = 0, why: string | null = null;
  const set = (s: number, w: string | null) => { if (s > best) { best = s; why = w; } };
  for (const [i, n] of row.names.entries()) {
    const label = i === 0 ? null : `ورد باسم «${n.raw}»`;
    if (n.norm === q) set(100 - Math.min(i, 5), label);
    else if (n.key === key) set(92 - Math.min(i, 5), label ?? "اختلاف في الهجاء");
    else if (n.norm.startsWith(q) || n.key.startsWith(key)) set(80, label);
    else if (n.norm.includes(q) || n.key.includes(key)) set(70, label);
    else if (key.length >= 3) {
      const allow = key.length <= 4 ? 1 : 2;
      const d = Math.min(levenshtein(key, n.key, allow), ...n.key.split(" ").map((w) => (w.length > 2 && (w[0] === key[0] || key.length >= 6) ? levenshtein(key, w, allow) : 99)));
      if (d <= allow) set(55 - d * 8, `تشابه في الرسم مع «${n.raw}»`);
    }
  }
  if (best < 45 && row.admin.includes(q)) set(45, "ضمن التقسيم الإداري");
  if (best < 30 && q.length > 2 && row.body.includes(q)) set(30, "ورد في نص المصدر");
  return [best, why];
}
export function search(ix: Index, f: Filters): Hit[] {
  const q = normalize(f.q ?? ""), key = nameKey(f.q ?? "");
  const out: Hit[] = [];
  for (const row of ix.rows) {
    const { place: p, atts } = row;
    if (f.province && !atts.some((a) => a.province === f.province)) continue;
    if (f.governorate && p.governorate !== f.governorate) continue;
    if (f.markaz && p.markaz !== f.markaz) continue;
    if (f.era && !atts.some((a) => a.era_id === f.era)) continue;
    if (f.status && p.status !== f.status) continue;
    if (f.located === "yes" && p.lat == null) continue;
    if (f.located === "no" && p.lat != null) continue;
    if (f.tenure && !atts.some((a) => a.tenure.includes(f.tenure!))) continue;
    const verification = placeVerification(atts);
    if (f.verification && verification !== f.verification) continue;
    const feddan = pick(atts, "feddan", f.era), ibra = pick(atts, "ibra", f.era), population = pick(atts, "population", f.era), rizaq = pick(atts, "rizaq", f.era);
    const inR = (v: number | null, a?: number, b?: number) => (a == null && b == null) || (v != null && (a == null || v >= a) && (b == null || v <= b));
    if (!inR(feddan, f.minF, f.maxF) || !inR(ibra, f.minI, f.maxI) || !inR(population, f.minP, f.maxP)) continue;
    const [s, why] = q ? score(row, q, key) : [1, null];
    if (q && !s) continue;
    out.push({ place: p, atts, verification, score: s, why, feddan, rizaq, ibra, population, province: atts[0]?.province ?? null });
  }
  const num = (k: "feddan" | "ibra" | "population") => (a: Hit, b: Hit) => (b[k] ?? -1) - (a[k] ?? -1);
  if (f.sort === "feddan" || f.sort === "ibra" || f.sort === "population") return out.sort(num(f.sort));
  if (f.sort === "name") return out.sort((a, b) => a.place.name.localeCompare(b.place.name, "ar"));
  return q ? out.sort((a, b) => b.score - a.score) : out;
}
/** أسماء متقاربة الرسم: للتنبيه فقط، ولا تُدمج. */
export function similarPlaces(ix: Index, place: Place, limit = 5): Suggestion[] {
  const mine = [place.name, ...place.names.map((n) => n.name)];
  return ix.rows.filter((r) => r.place.id !== place.id).map((r) => ({ id: r.place.id, name: r.place.name, score: Math.max(...mine.flatMap((m) => r.names.map((n) => similarity(m, n.raw)))) }))
    .filter((s) => s.score >= 0.6).sort((a, b) => b.score - a.score).slice(0, limit);
}
export function duplicatePairs(ix: Index, min = 0.82): { a: Place; b: Place; score: number; sameProvince: boolean }[] {
  const out: { a: Place; b: Place; score: number; sameProvince: boolean }[] = [];
  const buckets = new Map<string, Row[]>();
  for (const r of ix.rows) for (const w of new Set(r.names.flatMap((n) => n.key.split(" ").map((t) => t.slice(0, 2))))) { const l = buckets.get(w); if (l) l.push(r); else buckets.set(w, [r]); }
  const seen = new Set<string>();
  for (const rows of buckets.values()) for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) {
    const [x, y] = [rows[i], rows[j]], id = [x.place.id, y.place.id].sort().join("|");
    if (seen.has(id)) continue; seen.add(id);
    const s = similarity(x.place.name, y.place.name);
    if (s >= min) out.push({ a: x.place, b: y.place, score: s, sameProvince: !!x.atts[0]?.province && x.atts[0].province === y.atts[0]?.province });
  }
  return out.sort((a, b) => Number(b.sameProvince) - Number(a.sameProvince) || b.score - a.score);
}
export function searchTexts(d: Dataset, qRaw: string) {
  const q = normalize(qRaw); if (q.length < 2) return [];
  return d.texts.flatMap((t) => t.content.split("\n").filter((l) => normalize(l).includes(q)).map((line) => ({ source_id: t.source_id, page: t.page, line })));
}
export function parseFilters(sp: Record<string, string | string[] | undefined>): Filters {
  const s = (k: string) => { const v = sp[k]; const x = Array.isArray(v) ? v[0] : v; return x?.trim() ? x.trim().slice(0, 120) : undefined; };
  const n = (k: string) => { const v = s(k); const x = v == null ? NaN : Number(normalize(v).replace(/ /g, "")); return Number.isFinite(x) ? x : undefined; };
  return { q: s("q"), province: s("province"), governorate: s("governorate"), markaz: s("markaz"), era: s("era"), status: s("status"), verification: s("verification"), tenure: s("tenure"), located: s("located"), sort: s("sort"), minF: n("minF"), maxF: n("maxF"), minI: n("minI"), maxI: n("maxI"), minP: n("minP"), maxP: n("maxP") };
}
