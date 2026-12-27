import { levenshtein, nameKey, normalize } from "./arabic";
import { isHistoric, placeVerification } from "./labels";
import type { Attestation, Dataset, Place, Verification } from "./types";

export interface Filters {
  q?: string; province?: string; governorate?: string; markaz?: string; era?: string; status?: string; verification?: string; tenure?: string;
  minF?: number; maxF?: number; minI?: number; maxI?: number; minP?: number; maxP?: number; located?: string; scope?: string; sort?: string;
}
export interface Hit { place: Place; atts: Attestation[]; verification: Verification; score: number; why: string | null; feddan: number | null; rizaq: number | null; ibra: number | null; population: number | null; province: string | null }
export interface Suggestion { id: string; name: string; score: number; where: string | null }
interface Row { place: Place; atts: Attestation[]; names: { raw: string; key: string; norm: string }[]; admin: string; body: string; latin: string }
export interface Index { rows: Row[] }

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f\u02be\u02bf\u02b9\u02bcʿʾ'’]/g, "").toLowerCase();
export function buildIndex(d: Dataset): Index {
  const by = new Map<string, Attestation[]>();
  for (const a of d.attestations) { const l = by.get(a.place_id); if (l) l.push(a); else by.set(a.place_id, [a]); }
  const order = new Map(d.eras.map((e) => [e.id, e.sort]));
  return { rows: d.places.map((place) => {
    const atts = (by.get(place.id) ?? []).sort((x, y) => (order.get(x.era_id) ?? 9) - (order.get(y.era_id) ?? 9) || (x.year_ce ?? 1945) - (y.year_ce ?? 1945));
    const names = [...new Set([place.name, place.name_current, ...place.names.map((n) => n.name)].filter(Boolean) as string[])].map((raw) => ({ raw, key: nameKey(raw), norm: normalize(raw) }));
    return { place, atts, names, admin: normalize([place.governorate, place.markaz, ...atts.map((a) => a.province)].filter(Boolean).join(" ")), latin: plain(place.latin ?? ""), body: normalize([...new Set(atts.flatMap((a) => [a.text, a.holder, a.note]))].filter(Boolean).join(" ")) };
  }) };
}
const pick = (atts: Attestation[], k: "feddan" | "rizaq" | "ibra" | "population", era?: string) => atts.find((a) => a[k] != null && (!era || a.era_id === era))?.[k] ?? null;

function score(row: Row, q: string, key: string, fuzzy: boolean): [number, string | null] {
  let best = 0, why: string | null = null;
  const set = (s: number, w: string | null) => { if (s > best) { best = s; why = w; } };
  if (/[a-z]/i.test(q)) { const l = plain(q); if (row.latin.split(/[,،]\s*/).includes(l)) set(90, row.place.latin); else if (l.length > 2 && row.latin.includes(l)) set(68, row.place.latin); return [best, why]; }
  for (const [i, n] of row.names.entries()) {
    const label = i === 0 ? null : `ورد باسم «${n.raw}»`;
    if (n.norm === q) set(100 - Math.min(i, 5), label);
    else if (n.key === key) set(92 - Math.min(i, 5), label ?? "اختلاف في الهجاء");
    else if (n.norm.startsWith(q) || n.key.startsWith(key)) set(80, label);
    else if (n.norm.includes(q) || n.key.includes(key)) set(70, label);
    else if (fuzzy && key.length >= 3) {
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
  // التقريب الإملائي يُفعّل فقط حين تقل النتائج المباشرة، كي لا يغمرها
  let direct = 0; if (q) for (const r of ix.rows) if (r.names.some((n) => n.norm.includes(q) || n.key.includes(key))) direct++;
  const fuzzy = direct < 8;
  const out: Hit[] = [];
  for (const row of ix.rows) {
    const { place: p, atts } = row;
    if (f.province && !atts.some((a) => a.province === f.province && (!f.era || a.era_id === f.era))) continue;
    if (f.scope === "historic" && !isHistoric(atts)) continue;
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
    const [s, why] = q ? score(row, q, key, fuzzy) : [1, null];
    if (q && !s) continue;
    out.push({ place: p, atts, verification, score: s, why, feddan, rizaq, ibra, population, province: atts.find((a) => a.province)?.province ?? null });
  }
  const num = (k: "feddan" | "ibra" | "population") => (a: Hit, b: Hit) => (b[k] ?? -1) - (a[k] ?? -1);
  if (f.sort === "feddan" || f.sort === "ibra" || f.sort === "population") return out.sort(num(f.sort));
  if (f.sort === "name") return out.sort((a, b) => a.place.name.localeCompare(b.place.name, "ar"));
  return q ? out.sort((a, b) => b.score - a.score) : out;
}
const near = (x: string, y: string, min: number) => { const L = Math.max(x.length, y.length), max = Math.floor((1 - min) * L + 1e-9); if (!x || !y || Math.abs(x.length - y.length) > max) return 0; const d = levenshtein(x, y, max); return d > max ? 0 : 1 - d / L; };
/** أسماء متقاربة الرسم: للتنبيه فقط، ولا تُدمج. */
export function similarPlaces(ix: Index, place: Place, limit = 5): Suggestion[] {
  const mine = [...new Set([place.name, ...place.names.map((n) => n.name)].map(nameKey))], out: Suggestion[] = [];
  for (const r of ix.rows) { if (r.place.id === place.id) continue; let score = 0; for (const n of r.names) for (const m of mine) score = Math.max(score, near(m, n.key, 0.7)); if (score) out.push({ id: r.place.id, name: r.place.name, where: r.place.governorate ?? r.atts[0]?.province ?? null, score }); }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}
export function duplicatePairs(ix: Index, min = 0.88): { a: Place; b: Place; score: number; sameProvince: boolean }[] {
  const out: { a: Place; b: Place; score: number; sameProvince: boolean }[] = [], rows = ix.rows.map((r) => ({ r, k: r.names[0]?.key ?? "" })).filter((x) => x.k), buckets = new Map<string, typeof rows>();
  for (const x of rows) { const b = x.k.slice(-2) + (x.r.atts[0]?.province?.split("، ")[0] ?? ""); const l = buckets.get(b); if (l) l.push(x); else buckets.set(b, [x]); }
  for (const l of buckets.values()) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const s = near(l[i].k, l[j].k, min); if (s) out.push({ a: l[i].r.place, b: l[j].r.place, score: s, sameProvince: true }); }
  return out.sort((a, b) => b.score - a.score);
}
export function searchTexts(d: Dataset, qRaw: string) {
  const q = normalize(qRaw); if (q.length < 2) return [];
  return d.texts.flatMap((t) => t.content.split("\n").filter((l) => normalize(l).includes(q)).map((line) => ({ source_id: t.source_id, page: t.page, line })));
}
export function parseFilters(sp: Record<string, string | string[] | undefined>): Filters {
  const s = (k: string) => { const v = sp[k]; const x = Array.isArray(v) ? v[0] : v; return x?.trim() ? x.trim().slice(0, 120) : undefined; };
  const n = (k: string) => { const v = s(k); const x = v == null ? NaN : Number(normalize(v).replace(/ /g, "")); return Number.isFinite(x) ? x : undefined; };
  return { q: s("q"), province: s("province"), governorate: s("governorate"), markaz: s("markaz"), era: s("era"), status: s("status"), verification: s("verification"), tenure: s("tenure"), located: s("located"), scope: s("scope"), sort: s("sort"), minF: n("minF"), maxF: n("maxF"), minI: n("minI"), maxI: n("maxI"), minP: n("minP"), maxP: n("maxP") };
}
