import type { Dataset } from "./types"; import type { Index } from "./search"; import { hasPoint, pageRef } from "./labels"; import { km, STEPS, stepOf } from "./steps";
export type CensusRow = [string, string, string, string, number, number, number];
export interface Village { id: string; name: string; where: string; status: string; old: { name: string; src: string }[]; first: { t: string; ce: string; src: string; page: string; step: number } | null; pop: { total: number; m: number; f: number; as: string; markaz: string; rank: number; of: number; share: number } | null; feddan: number | null; ibra: number | null; extinct: { id: string; name: string; km: number }[]; located: boolean }
/** ملخص «قريتي»: كل قيمة من سجل قائم، وما لا سجل له يبقى null. */
export function village(d: Dataset, index: Index, census: CensusRow[], id: string): Village | null {
  const r = index.rows.find((x) => x.place.id === id); if (!r) return null; const p = r.place, S = new Map(d.sources.map((s) => [s.id, s.title]));
  const steps = r.atts.map((a) => ({ a, s: stepOf(a) })).filter((x): x is { a: typeof x.a; s: number } => x.s != null).sort((x, y) => x.s - y.s), f = steps[0];
  const cur = p.name_current ?? p.name, seen = new Set([cur]); const old = p.names.filter((n) => !seen.has(n.name) && !!seen.add(n.name)).map((n) => ({ name: n.name, src: S.get(n.source_id) ?? n.source_id }));
  const c = r.atts.find((a) => a.source_id === "census2017" && a.population != null); let pop: Village["pop"] = null;
  if (c) { const as = /^في التعداد: (.*) \((?:حضر|ريف)\)\. ذكور/.exec(c.note ?? "")?.[1], row = census.find((x) => x[6] === c.population && x[3] === as && `${x[0]}، ${x[1]}` === c.province);
    if (row) { const l = census.filter((x) => x[0] === row[0] && x[1] === row[1] && !x[3].startsWith("الملحقات")), sum = census.filter((x) => x[0] === row[0] && x[1] === row[1]).reduce((s, x) => s + x[6], 0); pop = { total: row[6], m: row[4], f: row[5], as: row[3], markaz: row[1], rank: 1 + l.filter((x) => x[6] > row[6]).length, of: l.length, share: row[6] / sum }; } }
  const pt = hasPoint(p) ? p : null; const extinct = !pt ? [] : d.places.filter((x) => x.status === "extinct" && x.id !== id && hasPoint(x)).map((x) => ({ id: x.id, name: x.name, km: km(pt, x as { lat: number; lng: number }) })).filter((x) => x.km <= 25).sort((a, b) => a.km - b.km).slice(0, 3);
  const pick = (k: "feddan" | "ibra") => r.atts.find((a) => a[k] != null)?.[k] ?? null;
  return { id, name: cur, status: p.status, where: [pop?.markaz, p.governorate && `محافظة ${p.governorate}`].filter(Boolean).join("، "), old, first: f ? { t: STEPS[f.s].t, ce: STEPS[f.s].ce, src: S.get(f.a.source_id) ?? STEPS[f.s].src, page: pageRef(f.a.page), step: f.s } : null, pop, feddan: pick("feddan"), ibra: pick("ibra"), extinct, located: !!pt };
}
