// يبني data/generated من: القيود المقابلة بالصورة + ملف الأستاذ الأصلي (data/source/legacy) + ما في data/extra.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { ENTRIES as FIRST, LINKS, W } from "../data/source/tuhfa-p06-14.mjs"; import { ENTRIES_15 } from "../data/source/tuhfa-p15-19.mjs"; import { ENTRIES_20 } from "../data/source/tuhfa-p20-25.mjs"; import { TUHFA_TEXT } from "./parse-tuhfa.mjs"; import * as TUKH from "../data/source/ramzi-tukh.mjs"; import * as SHIBIN from "../data/source/ramzi-shibin.mjs"; import { MOVES } from "../data/source/moves.mjs"; import { sources, eras } from "../data/source/reference.mjs"; import { slim } from "../lib/hydrate.mjs"; import { linkCensus } from "./link-census.mjs"; import { linkPost } from "./link-post.mjs";
/* المحافظة من رمز EGYLandscape (أول رقمين = الرمز الرسمي)، لا من حدود مبسطة تخطئ عند الأطراف. أرمنت وإسنا انتقلا من قنا إلى الأقصر. */
const GOV = { "01": "القاهرة", "02": "الإسكندرية", "03": "بورسعيد", "04": "السويس", 11: "دمياط", 12: "الدقهلية", 13: "الشرقية", 14: "القليوبية", 15: "كفر الشيخ", 16: "الغربية", 17: "المنوفية", 18: "البحيرة", 19: "الإسماعيلية", 21: "الجيزة", 22: "بني سويف", 23: "الفيوم", 24: "المنيا", 25: "أسيوط", 26: "سوهاج", 27: "قنا", 28: "أسوان", 29: "الأقصر", 31: "البحر الأحمر", 32: "الوادي الجديد", 33: "مطروح", 34: "شمال سيناء", 35: "جنوب سيناء" };
const govOf = (id) => { const c = /^egl-(\d{2})(\d{2})/.exec(id); return !c ? null : c[1] === "27" && ["04", "05"].includes(c[2]) ? "الأقصر" : GOV[c[1]] ?? null; };
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), leg = (f) => JSON.parse(fs.readFileSync(path.join(root, "data/source/legacy", f), "utf8")); const COLLATED = "2026-12-27";
const scan = (p) => `@${p}`;
const nk = (s) => s.replace(/[\u064b-\u065f\u0640]/g, "").replace(/[إأآٱ]/g, "ا").replace(/[ىئ]/g, "ي").replace(/ؤ/g, "و").replace(/ة/g, "ه").replace(/ء/g, "").trim().split(/\s+/).map((w) => { if (w.length > 4 && w.startsWith("ال")) w = w.slice(2); return ["ميت", "منيه", "مني"].includes(w) ? "منيه" : w.replace(/^شبر[ياه]$/, "شبرا"); }).join(" ");
const by = (cell) => { const o = {}; for (const m of (cell ?? "").matchAll(/([^()،,][^()]*?)\s*\(([^()]*)\)/g)) for (const c of m[2].split(/[،,]/)) { const k = c.trim(); if (k) o[k] = m[1].replace(/^[\s،,]+/, "").trim(); } return o; };
const ROM = { I: 1, II: 2, III: 3, IV: 4, V: 5 };
/** «V, p. 49» ← «ج 5، ص 49»؛ «II, vol. 1, p. 46» ← «ق 2، ج 1، ص 46». رقم مجرد يبقى رقمًا. */
const pageOf = (list, code) => { const s = list.split(";").map((x) => x.trim()).find((x) => x.startsWith(`${code} `)); if (!s) return null; const t = s.replace(/^.*?\)\s*,?\s*/, "").trim(); if (!t) return null; if (/^Map/.test(t)) return t.replace(/^Map\s*#\s*/, "خريطة "); return t.replace(/^(I{1,3}|IV|V)(?=,|$)/, (x) => `${code === "ID" ? "ج" : "ق"} ${ROM[x]}`).replace(/, vol\. /g, "، ج ").replace(/, pp?\. /g, "، ص ").replace(/^pp?\. /, "").replace(/ & /g, " و").replace(/, /g, "، "); };
const ref = (p) => (p && /^\d/.test(p) ? `ص ${p}` : p);
const places = [], attestations = [], corrections = [], P = new Map(); const none = (v) => (!v || v === "لا يوجد" ? null : v);
/* 1) فهرس EGYLandscape كما ورد في الملف الأصلي */
const SRC = [["IM", "ا م", 13, "mammati", "salahi", null, "شاهد اسم وعمل؛ لا يُنسب إلى سجل الروك نفسه"], ["NB", "ن ب", 14, "nabulusi", "nabulusi-642"], ["ID", "ا د", 15, "duqmaq", "duqmaq"], ["IG", "ا ج", 16, "tuhfa", "mamluk-880"], ["S50", "خ ٥٠", 17, "egylandscape", "modern", 1913, "خريطة المساحة 1:50000"], ["Ramzī", "رمزي", 18, "ramzi", "modern", null, "القاموس الجغرافي، حتى 1945م"]];
const im = new Map();
for (const r of leg("gazetteer.json")) {
  const id = `egl-${r[0]}`, prov = by(r[5]), dist = by(r[6]), st = by(r[4]); const names = [];
  const add = (name, kind, source_id, ref) => { if (name && !names.some((n) => n.name === name)) names.push(slim({ name, kind, source_id, ref })); };
  const modern = none(r[18]) ?? none(r[17]);
  for (const [code, ar, col, source_id, era_id, year_ce, note] of SRC) {
    const nm = none(r[col]); if (!nm) continue; const page = pageOf(r[10], code); add(nm, col > 16 ? "modern" : "principal", source_id, ref(page));
    const pr = none(prov[ar]), di = none(dist[ar]); const a = slim({ id: `${id}-${code}`, place_id: id, era_id, year_ce, source_id, page, province: pr && [pr, col > 16 && di && di !== pr ? `مركز ${di}` : null].filter(Boolean).join("، "), note, scan_url: code === "IG" && /^\d+$/.test(page ?? "") ? scan(page) : null, verification: "academic" }); a.recorded = nm; attestations.push(a);
    if (code === "IM") for (const p of (page ?? "").match(/\d+/g) ?? []) { if (!im.has(+p)) im.set(+p, []); im.get(+p).push([nm, r[5], id]); }
  }
  for (const [c, n] of Object.entries(by(r[2]))) add(none(n), "alternative", SRC.find((s) => s[1] === c)?.[3] ?? "egylandscape");
  if (!names.length) add((r[1].split("(")[0].trim() || r[11].split("(")[0].trim() || r[0]), "principal", "egylandscape");
  const gone = st["رمزي"] === "مندرس"; const main = none(r[18]) ?? none(r[17]) ?? names[0].name, old = names.find((n) => n.kind === "principal")?.name;
  const p = { id, name: gone && old ? old : main, name_current: gone ? null : modern, governorate: govOf(id), status: gone ? "extinct" : r[21] === "unlocated" ? "unlocated" : modern ? "continuing" : "undetermined", lat: r[20]?.[0] ?? null, lng: r[20]?.[1] ?? null, location_confidence: r[20] ? "probable" : null, location_source_id: r[20] ? "egylandscape" : null, latin: [...new Set([r[11], r[12]].filter(Boolean).join(", ").replace(/\s*\([^)]*\)/g, "").split(/\s*[,،]\s*/).filter(Boolean))].join(", "), names, notes: r[8] ? `${r[8]} (${r[9] || "EGYLandscape"})` : null, external_id: r[0], _markaz: none(dist["رمزي"]), _gov: govOf(id) };
  places.push(p); P.set(id, p);
}
/* 2) أسماء ابن مماتي المدونة في الملف الأصلي: تُربط بالصفحة والاسم والعمل، وما لم يُربط يبقى سجلًا مستقلًا */
const { names: mam, identify } = leg("mammati.json"), ident = new Map(identify.map(([n, m, t]) => [n, [m, t]])); const at = new Map(attestations.map((a) => [a.id, a])); let linked = 0;
mam.forEach(([p, region, name], i) => {
  const url = `https://ablibrary.net/book_content/b/14761/${p + 4}?lang=ar`; const c = (im.get(p) ?? []).filter((x) => nk(x[0]) === nk(name)), c2 = c.filter((x) => nk(x[1]).includes(nk(region))); const hit = (c2.length ? c2 : c); const first = mam.findIndex((x) => x[2] === name) === i, extra = first ? ident.get(name) : null; const t = extra ? extra[1] : null;
  if (hit.length === 1) { const a = at.get(`${hit[0][2]}-IM`); a.url = url; if (t) a.note = `${a.note}. ${t}`; linked++; return; }
  const id = `mammati-${p}-${String(i + 1).padStart(3, "0")}`;
  places.push({ id, name, names: [{ name, kind: "principal", source_id: "mammati", ref: `ص ${p}` }], notes: [extra?.[0] && `تعيين مرجعي: ${extra[0]}.`, hit.length > 1 && "في الصفحة أكثر من موضع بهذا الاسم، فلم يُربط بواحد منها."].filter(Boolean).join(" ") || null });
  attestations.push(slim({ id: `${id}-IM`, place_id: id, era_id: "salahi", source_id: "mammati", page: String(p), province: region, note: ["شاهد اسم وعمل؛ لا يُنسب إلى سجل الروك نفسه", t].filter(Boolean).join(". "), url, verification: "preliminary" }));
});
/* 2ب) نقل الشواهد المعتمد من الباحث، مع إثباته في سجل التصويبات */
for (const v of MOVES) {
  const a = P.get(`egl-${v.from}`), b = P.get(`egl-${v.to}`);
  for (const c of v.codes) { const x = at.get(`egl-${v.from}-${c}`); if (!x) throw new Error(`شاهد مجهول: ${v.from}-${c}`); x.place_id = b.id; const i = a.names.findIndex((n) => n.name === x.recorded); if (i >= 0) { const [n] = a.names.splice(i, 1); if (!b.names.some((y) => y.name === n.name)) b.names.push(n); } corrections.push({ id: `${x.id}-place`, attestation_id: x.id, field: "place", original: a.name, corrected: b.name, corrected_on: v.on, reference: v.reference, by_whom: v.by }); }
}
const merged = {};
for (const v of SHIBIN.MERGE) { const i = places.findIndex((p) => p.id === v.from), b = P.get(`egl-${v.to}`); if (i < 0 || !b) throw new Error(`سجل مجهول: ${v.from}`); const [p] = places.splice(i, 1); merged[v.from] = b.id; for (const n of p.names) if (!b.names.some((y) => y.name === n.name)) b.names.push({ ...n, kind: "alternative" }); for (const x of attestations) if (x.place_id === v.from) { x.place_id = b.id; x.note = `${x.note}. رُبط اعتمادًا على ${v.ref}`; } }
/* 3) القيود المقابلة بصورة التحفة السنية: تحل أرقامها محل شاهد الاسم المجرد من المصدر نفسه */
const ENTRIES = [...FIRST, ...ENTRIES_15, ...ENTRIES_20, ...TUHFA_TEXT()]; const drop = new Set(), aliases = {}, mine = {};
ENTRIES.forEach((e, idx) => {
  const old = `tuhfa-${String(e.p).padStart(3, "0")}-${String(idx + 1).padStart(3, "0")}`, L = e.l ?? LINKS[idx + 1], joint = Array.isArray(L), page = e.pg ?? String(e.p), province = W[e.w]; let pid = old;
  const own = [e.n, ...(e.a ?? [])].map((name, k) => ({ name, kind: k ? "alternative" : "principal", source_id: "tuhfa", ref: `ص ${page}` }));
  if (L && !joint) { pid = `egl-${L}`; const p = P.get(pid); if (!p) throw new Error(`رابط مجهول ${L}`); for (const n of own) if (!p.names.some((x) => nk(x.name) === nk(n.name))) p.names.push({ ...n, kind: "alternative" }); drop.add(`${pid}-IG`); aliases[old] = pid; }
  else { if (joint) for (const x of L) if (!P.get(`egl-${x}`)) throw new Error(`رابط مجهول ${x}`); places.push({ id: old, name: e.n, names: own, parts: joint ? L.map((x) => `egl-${x}`) : [], notes: joint ? "قيد مالي مشترك بين أكثر من موضع، فلا تُنسب أرقامه إلى واحد منها." : null }); }
  (mine[e.p] ??= []).push([e.n, pid, e.t]);
  const variants = (e.v ?? []).map(([field, ms, value]) => ({ field, ms, value })), u = e.u ?? [];
  const mk = (era, o) => {
    const vs = variants.filter((v) => v.field in o && (v.field !== "ibra" || era === "mamluk-777"));
    if (!["feddan", "rizaq", "ibra", "holder", "ibra_note"].some((k) => o[k] != null) && !u.some((k) => k in o)) return;
    const a = { id: `${old}-${era}`, place_id: pid, era_id: era, source_id: "tuhfa", page, province, ...o, text: e.t, variants: vs, uncertain: u.filter((k) => k in o || k === "name"), note: e.note, scan_url: scan(e.p), verification: vs.length ? "conflict" : "preliminary", recorded: e.n };
    for (const [field, original, corrected] of e.c ?? []) { const late = field === "holder" || (field === "ibra" && e.i2 === Number(corrected)); if ((["feddan", "rizaq", "name"].includes(field) ? "nasiri" : late ? "mamluk-880" : "mamluk-777") === era) corrections.push({ id: `${a.id}-${field}`, attestation_id: a.id, field, original, corrected, corrected_on: COLLATED, reference: `صورة طبعة بولاق 1898، ص ${page}`, by_whom: "مقابلة أولية بالصورة (Claude)، تنتظر اعتماد الباحث" }); }
    attestations.push(slim(a));
  };
  mk("nasiri", { feddan: e.f ?? null, rizaq: e.r ?? null }); mk("mamluk-777", { ibra: e.i1 ?? null, holder: e.h1 ?? null }); mk("mamluk-880", { ibra: e.i2 ?? null, ibra_note: e.n2 ?? null, holder: e.h2 ?? null, tenure: e.x ?? [] });
});
/* 4) تعداد 2017 لكل القرى: قواعد الربط في link-census.mjs */
const census = JSON.parse(fs.readFileSync(path.join(root, "data/source/census2017.json"), "utf8")), { links: cl, review: cr } = linkCensus(census, places); const pop = cl.size;
for (const [id, { i, why }] of cl) { const r = census[i]; attestations.push({ id: `${id}-c2017`, place_id: id, era_id: "modern", year_ce: 2017, source_id: "census2017", province: `${r[0]}، ${r[1]}`, population: r[6], note: `في التعداد: ${r[3]} (${r[2]}). ذكور ${r[4]}، إناث ${r[5]}. أساس الربط: ${why}.`, verification: "preliminary" }); }
/* 4ب) حقائق رمزي المقروءة من الصورة: الأسماء القديمة تدخل البحث، والوقائع تُعرض في البطاقة */
const ramzi = {};
for (const { RAMZI, IMG } of [TUKH, SHIBIN]) for (const [k, r] of Object.entries(RAMZI)) {
  const id = `egl-${k}`, p = P.get(id), a = at.get(`${id}-Ramzī`); if (!p || !a) throw new Error(`مادة رمزي بلا سجل: ${k}`); if (r.from && !P.get(`egl-${r.from}`)) throw new Error(`أصل مجهول: ${r.from}`);
  const pg = /ص ([\d-]+)/.exec(a.page)?.[1]; if (pg !== r.p.join("-")) throw new Error(`صفحة رمزي مختلفة: ${k} ${pg}`); a.scan_url = `~${IMG[r.p[0]]}`;
  for (const [name, where] of r.old ?? []) if (!p.names.some((n) => nk(n.name) === nk(name))) p.names.push({ name, kind: "alternative", source_id: "ramzi", ref: `ص ${r.p[0]}، عن: ${where}` });
  ramzi[id] = { ...r, from: r.from && `egl-${r.from}`, pages: r.p.map((x) => [x, IMG[x]]) };
}
for (const t of [...TUKH.TUHFA, ...SHIBIN.TUHFA]) { const o = { place_id: `egl-${t.id}`, source_id: "tuhfa", page: String(t.p), province: t.w, text: t.t, scan_url: scan(t.p), verification: "preliminary", note: [`رُبط اعتمادًا على محمد رمزي، ق 2، ج 1، ص ${t.r}`, t.extra].filter(Boolean).join(". ") }, id = `tuhfa-0${t.p}-${t.id}`; if (t.feddan != null) attestations.push(slim({ ...o, id: `${id}-nasiri`, era_id: "nasiri", feddan: t.feddan, rizaq: t.rizaq })); attestations.push(slim({ ...o, id: `${id}-mamluk-777`, era_id: "mamluk-777", ibra: t.ibra, holder: t.h1 }), slim({ ...o, id: `${id}-mamluk-880`, era_id: "mamluk-880", holder: t.h2 })); const p = P.get(o.place_id), n = t.t.split(":")[0]; if (!p.names.some((x) => nk(x.name) === nk(n))) p.names.push({ name: n, kind: "alternative", source_id: "tuhfa", ref: `ص ${t.p}` }); }
/* 5) نص الكتاب كاملًا؛ الصفحات المقابلة تُعرض بنصها المصحح */
const texts = leg("book.json").map(([p, level, content]) => { const m = mine[p]; return { id: `tuhfa-${p}`, source_id: "tuhfa", page: p, level: m ? 5 : level, content: m ? m.map(([n, , t]) => `${n}: ${t}`).join("\n") : content.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)), scan_url: scan(p) }; });
const fiscal = leg("fiscal.json"), provinceTotals = fiscal.provinces.map(([n, section, villages, ibra, fraction, page, note]) => ({ province: n === "الضواحي" ? "ضواحي القاهرة" : n, section, villages, ibra, fraction: fraction || null, page, note: note || null }));
const clean = ({ _markaz, _gov, ...p }) => slim(p), rec = attestations.filter((a) => !drop.has(a.id)).map(({ recorded, ...a }) => (recorded && nk(recorded) !== nk(P.get(a.place_id)?.name ?? recorded) ? { ...a, note: [`الاسم فيه: ${recorded}`, a.note].filter(Boolean).join(". ") } : a));
const dataset = { version: COLLATED, sources, eras, provinceTotals, places: places.map(clean), attestations: rec, corrections, texts };
const extra = path.join(root, "data/extra"); if (fs.existsSync(extra)) for (const f of fs.readdirSync(extra).filter((f) => f.endsWith(".json")).sort()) { const d = JSON.parse(fs.readFileSync(path.join(extra, f), "utf8")); for (const k of ["places", "attestations", "corrections", "texts", "sources"]) if (d[k]) { const ids = new Set(dataset[k].map((x) => x.id)); dataset[k].push(...d[k].filter((x) => !ids.has(x.id)).map(slim)); } }
const expect = ENTRIES.reduce((s, e) => s + (e.c?.length ?? 0), 0) + MOVES.reduce((s, v) => s + v.codes.length, 0); if (corrections.length !== expect) throw new Error(`تصويبات مفقودة: ${corrections.length}/${expect}`);
const out = path.join(root, "data/generated"); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(path.join(root, "public/data"), { recursive: true });
const json = JSON.stringify(dataset); fs.writeFileSync(path.join(out, "dataset.mjs"), `export default JSON.parse(${JSON.stringify(json)});\n`); fs.writeFileSync(path.join(out, "dataset.d.mts"), "declare const d: unknown; export default d;\n"); fs.writeFileSync(path.join(out, "dataset.json"), json);
fs.writeFileSync(path.join(out, "extra.json"), JSON.stringify({ aliases: { ...aliases, ...merged }, fiscal, ramzi, entryLinks: Object.fromEntries(Object.entries(mine).map(([p, l]) => [p, Object.fromEntries(l.map(([n, id]) => [n, id]))])) }));
fs.copyFileSync(path.join(root, "data/source/census2017.json"), path.join(root, "public/data/census2017.json"));
/* الرموز البريدية: ملف لكل محافظة في data/source/postcodes */
const pdir = path.join(root, "data/source/postcodes"), pfiles = fs.readdirSync(pdir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(pdir, f), "utf8")));
const post = linkPost(pfiles, places, census, new Map([...cl].map(([id, { i }]) => [id, census[i][1]])));
fs.writeFileSync(path.join(root, "data/generated/postcodes.json"), JSON.stringify({ govs: pfiles.map((f) => f.gov), byPlace: Object.fromEntries(post.links) }));
fs.writeFileSync(path.join(root, "public/data/postcodes.json"), JSON.stringify(pfiles.flatMap((f) => f.rows.map((r) => [f.gov, r[2], r[1], String(r[0])]))));
console.log("مكاتب البريد:", pfiles.reduce((s, f) => s + f.rows.length, 0), "مربوط:", post.links.size); if (process.env.POST_DEBUG) console.log(post.loose);
fs.writeFileSync(path.join(root, "public/data/census-review.json"), JSON.stringify(cr.map(([p, c, why]) => [p._gov, p._markaz ?? "", p.name_current, why, c.map((i) => `${census[i][3]} (${census[i][1]}): ${census[i][6].toLocaleString("en-US")}`).join("؛ "), p.id]))); fs.copyFileSync(path.join(root, "data/source/legacy/units.json"), path.join(root, "public/data/units.json"));
const n = (f) => places.filter(f).length; console.log(`أماكن ${places.length} | شهادات ${rec.length} | بإحداثيات ${n((p) => p.lat != null)} | مندثرة ${n((p) => p.status === "extinct")} | أسماء ابن مماتي ${new Set(rec.filter((a) => a.era_id === "salahi").map((a) => a.place_id)).size} (رُبط من قائمة الملف ${linked}/${mam.length}) | سكان ${pop} | تصويبات ${corrections.length} | ${(json.length / 1e6).toFixed(1)}MB`);
