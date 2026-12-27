import { describe, expect, it, beforeAll } from "vitest";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { execSync } from "node:child_process";
import { nameKey, normalize, similarity } from "../lib/arabic";
import { buildIndex, duplicatePairs, parseFilters, search, searchTexts, similarPlaces } from "../lib/search";
import { parseTuhfaPage } from "../lib/tuhfa-parser";
import { fromEgyLandscape, splitBySource } from "../lib/egylandscape";
import { mapRow, guessMapping } from "../lib/import";
import type { Dataset } from "../lib/types";
import { hydrate } from "../lib/hydrate.mjs";
const d = hydrate(JSON.parse(fs.readFileSync("data/generated/dataset.json", "utf8"))) as Dataset;
const ix = buildIndex(d);
const find = (q: string) => search(ix, { q }).map((h) => h.place.name);

describe("البحث العربي", () => {
  it("التطبيع", () => { expect(normalize("شُبْرَى الأبراج ٣٤٥")).toBe("شبري الابراج 345"); expect(nameKey("شبرا")).toBe(nameKey("شبرى")); expect(nameKey("ميت كنانة")).toBe(nameKey("منية كنانه")); });
  it("الاسم الحديث والقديم والبديل", () => { expect(find("شبرى الشهيد")[0]).toBe("شبرا الخيمة"); expect(find("بركة الحجاج")).toContain("البركة"); expect(find("منية كنانة")[0]).toBe("ميت كنانة"); expect(search(ix, { q: "طوخ مجول" })[0].place.id).toBe("egl-140801"); expect(find("ببيج غيلان")[0]).toBe("منيل هاني"); expect(find("Tukh Mugul".replace("Tukh", "Tuh"))[0]).toBe("طوخ"); });
  it("جزء الاسم وخطأ الهجاء", () => { expect(find("ياقوس")).toContain("سرياقوس"); expect(find("سندبيص")).toContain("سندبيس"); expect(search(ix, { q: "شبرا" }).slice(0, 40).every((h) => [h.place.name, ...h.place.names.map((n) => n.name)].some((n) => nameKey(n).includes("شبر")))).toBe(true); });
  it("يوضح سبب المطابقة", () => expect(search(ix, { q: "بركة الحجاج" })[0].why).toContain("بركة الحجاج"));
  it("المدى والإقليم", () => { const r = search(ix, { province: "القليوبية", era: "nasiri", minF: 3000, sort: "feddan" }); expect(r[0].place.name).toBe("ناي وطنان"); expect(r.every((h) => h.feddan! >= 3000)).toBe(true); });
  it("أرقام هندية في المرشحات", () => expect(parseFilters({ minF: "٣٠٠٠" }).minF).toBe(3000));
  it("داخل النصوص", () => expect(searchTexts(d, "كسوة الحرمين")[0].page).toBe(9));
  it("التشابه لا يدمج", () => { expect(similarity("أجهور الكبرى", "أجهور الصغرى")).toBeLessThan(1); const p = d.places.find((p) => p.name === "ميت كنانة")!; expect(similarPlaces(ix, p).length).toBeGreaterThan(0); const t = Date.now(); expect(duplicatePairs(ix).length).toBeGreaterThan(0); expect(Date.now() - t).toBeLessThan(3000); });
});
describe("سلامة البيانات", () => {
  it("كل شهادة لها مصدر وصفحة وصورة، ولا سجل أخضر دون اعتماد بشري", () => { const s = new Set(d.sources.map((x) => x.id)), e = new Set(d.eras.map((x) => x.id)), p = new Set(d.places.map((x) => x.id)); for (const a of d.attestations) { expect(s.has(a.source_id) && e.has(a.era_id) && p.has(a.place_id)).toBe(true); expect(a.verification).not.toBe("original"); } });
  it("معرّفات فريدة", () => { for (const k of ["places", "attestations", "corrections", "texts"] as const) expect(new Set(d[k].map((x) => x.id)).size).toBe(d[k].length); });
  it("ملف الأستاذ محفوظ كاملًا", () => { const g = JSON.parse(fs.readFileSync("data/source/legacy/gazetteer.json", "utf8")), m = JSON.parse(fs.readFileSync("data/source/legacy/mammati.json", "utf8")); const ids = new Set(d.places.map((p) => p.external_id).filter(Boolean)); expect(g.length).toBe(5356); expect(g.every((r: any) => ids.has(r[0]))).toBe(true); expect(m.names.length).toBe(226); const im = d.attestations.filter((a) => a.source_id === "mammati"); for (const [p, , n] of m.names) expect(im.some((a) => a.page!.includes(String(p)) && [d.places.find((x) => x.id === a.place_id)!].some((x) => x.names.some((y) => nameKey(y.name) === nameKey(n)))), `${n} ص ${p}`).toBe(true); expect(d.texts.length).toBe(267); expect(d.provinceTotals.length).toBe(20); });
  it("سكان المحافظات تطابق إجمالي الجمهورية", () => { const p = JSON.parse(fs.readFileSync("data/source/population.json", "utf8")); expect(p.rows.length).toBe(27); for (let i = 0; i < 4; i++) expect(p.rows.reduce((s: number, r: any) => s + r[i + 1], 0)).toBe(p.total[i]); });
  it("تعداد القرى يطابق المحافظات والجمهورية، وكل رقم مربوط ببطاقة واحدة", () => {
    const c: any[][] = JSON.parse(fs.readFileSync("data/source/census2017.json", "utf8")), p = JSON.parse(fs.readFileSync("data/source/population.json", "utf8")); expect(c.length).toBe(5956);
    for (const r of p.rows) expect(c.filter((x) => x[0] === r[0]).reduce((s, x) => s + x[6], 0), r[0]).toBe(r[3]); for (const x of c) expect(x[4] + x[5]).toBe(x[6]);
    const l = d.attestations.filter((a) => a.source_id === "census2017"); expect(l.length).toBeGreaterThan(3300); expect(new Set(l.map((a) => a.place_id)).size).toBe(l.length); expect(new Set(l.map((a) => `${a.province}|${a.note}`)).size).toBe(l.length);
  });
  it("لا مساحة ولا عبرة منسوبة إلى الروك الصلاحي", () => expect(d.attestations.filter((a) => a.era_id === "salahi" && (a.feddan ?? a.ibra ?? a.kharaj) != null).length).toBe(0));
  it("طوخ مجول: ربط كامل عبر المصادر", () => { const a = d.attestations.filter((x) => x.place_id === "egl-140801"); expect(a.find((x) => x.era_id === "salahi")!.province).toBe("الشرقية"); expect(a.find((x) => x.era_id === "nasiri")!.feddan).toBe(3450); expect(a.some((x) => x.id.endsWith("-IG"))).toBe(false); });
  it("القيد المشترك لا يُنسب إلى مواضعه", () => { for (const p of d.places.filter((p) => p.parts.length)) for (const x of p.parts) expect(d.attestations.some((a) => a.place_id === x && a.text && a.text === d.attestations.find((b) => b.place_id === p.id)!.text)).toBe(false); });
  it("الأرقام المثبتة موجودة في نص المصدر", () => { for (const a of d.attestations.filter((a) => a.id.match(/^tuhfa-\d+-\d{3}-/))) for (const k of ["feddan", "ibra"] as const) { const v = a[k]; if (v == null || v === 5000) continue; expect(a.text, `${a.id} ${k}`).toContain(String(Math.floor(v))); } });
  it("الرزق لا يزيد على المساحة", () => { for (const a of d.attestations) if (a.feddan != null && a.rizaq != null) expect(a.rizaq).toBeLessThanOrEqual(a.feddan); });
  it("كل إحداثية داخل مصر ولها مصدر", () => { for (const p of d.places) if (p.lat != null) { expect(p.lat).toBeGreaterThan(21); expect(p.lng!).toBeLessThan(37.5); expect(p.location_source_id).toBeTruthy(); } });
});
describe("محللات المصادر", () => {
  it("صفحة ويكي مصدر حقيقية", () => {
    const { entries, level } = parseTuhfaPage(fs.readFileSync("tests/fixtures/tuhfa-9.txt", "utf8")); expect(level).toBe(3);
    const by = (n: string) => entries.find((e) => e.name.includes(n))!;
    expect(by("برشوب")).toMatchObject({ feddan: 1366, rizaq: 53, ibra: 6000 });
    expect(by("ترسا")).toMatchObject({ feddan: 840, rizaq: 43.5, ibra: 4000 });
    expect(by("القشيش").variants[0]).toMatchObject({ field: "feddan", value: "376" });
    expect(by("المريج").ibraNote).toBe("استقرت بحق النصف");
  });
  it("EGYLandscape", () => {
    expect(splitBySource("حلوان (ا م، ا د، ا ج، خ ٥٠)، حلوان البلد (رمزي)")).toMatchObject({ "ا م": "حلوان", "رمزي": "حلوان البلد" });
    const r = fromEgyLandscape({ PlaceID: "010205", PNameAR: "حلوان (ا م، ا د، ا ج، خ ٥٠)، حلوان البلد (رمزي)", ProvinceAR: "الاطفيحية (ا م، ا د، ا ج)، الجيزة (خ ٥٠، رمزي)", SourcesList: "IM (ا م), p. 131 ; IG (ا ج), p. 149" }, false, [31.3, 29.8])!;
    expect(r.place).toMatchObject({ name: "حلوان البلد", lat: 29.8, external_id: "010205" });
    expect(r.attestations.find((a) => a.era_id === "salahi")).toMatchObject({ source_id: "mammati", province: "الاطفيحية", page: "p. 131", verification: "academic" });
  });
  it("استيراد جدول عام: يربط الأعمدة ويحفظ ما لا يعرفه", () => {
    const h = ["الاسم القديم", "الاسم الحالي", "المركز", "المساحة بالفدان", "العبرة", "عمود خاص"]; const m = guessMapping(h);
    expect(m["المساحة بالفدان"]).toBe("feddan"); expect(m["عمود خاص"]).toBe("");
    const r = mapRow(Object.fromEntries(h.map((x, i) => [x, ["طوخ", "طوخ", "طوخ", "١٬٢٠٠", "نحو 500", "قيمة"][i]])), m, { source_id: "ramzi", era_id: "modern" })!;
    expect(r.attestations[0].feddan).toBe(1200); expect(r.attestations[0].ibra).toBeNull(); expect(r.warnings.join()).toContain("العبرة"); expect(r.attestations[0].raw_text).toContain("عمود خاص: قيمة");
  });
});
describe("قاعدة البيانات", () => {
  let db: PGlite; const A = "00000000-0000-0000-0000-00000000000a", U = "00000000-0000-0000-0000-00000000000b";
  const as = async (role: string, uid: string | null, q: string, p: unknown[] = []) => { await db.exec(`reset role; select set_config('t.uid','${uid ?? ""}',false); set role ${role}`); try { return await db.query<any>(q, p); } finally { await db.exec("reset role"); } };
  beforeAll(async () => {
    execSync("node scripts/make-seed-sql.mjs"); db = new PGlite();
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid',true),'')::uuid $$; grant usage on schema auth to public; insert into auth.users values ('${A}'),('${U}');`);
    await db.exec(fs.readFileSync("supabase/migrations/001_init.sql", "utf8")); const seed = fs.readFileSync("supabase/seed.sql", "utf8"); await db.exec(seed); await db.exec(seed);
    await db.exec(`insert into public.admins values ('${A}')`);
  }, 60000);
  it("البذرة كاملة وتُقرأ للعامة", async () => { expect((await as("anon", null, "select count(*)::int n from places")).rows[0].n).toBe(d.places.length); expect((await as("anon", null, "select count(*)::int n from attestations")).rows[0].n).toBe(d.attestations.length); });
  it("العامة والمستخدم غير المسؤول لا يكتبون ولا يرون الطابور", async () => {
    await expect(as("anon", null, "insert into places(name) values ('x')")).rejects.toThrow(); await expect(as("authenticated", U, "insert into places(name) values ('x')")).rejects.toThrow();
    await expect(as("anon", null, "select * from staged")).rejects.toThrow(); expect((await as("authenticated", U, "select * from audit_log")).rows.length).toBe(0); await expect(as("authenticated", U, "select approve_staged(1)")).rejects.toThrow(/غير مصرح/);
  });
  it("الاعتماد يضيف ولا يستبدل، والسجل المعلق مخفي", async () => {
    const pid = "egl-140901"; const payload = { place: { name: "قليوب", governorate: "خطأ", lat: 25, lng: 30, location_source_id: "ramzi", names: [{ name: "قليوب البلد", kind: "modern", source_id: "ramzi" }] }, attestations: [{ era_id: "modern", source_id: "ramzi", population: 100, year_ce: 1927, verification: "original" }] };
    const id = (await as("authenticated", A, "insert into staged(batch,label,payload) values ('b','قليوب',$1) returning id", [payload])).rows[0].id;
    await as("authenticated", A, "select approve_staged($1,$2)", [id, pid]); const p = (await db.query<any>("select * from places where id=$1", [pid])).rows[0];
    expect(p.governorate).toBe("القليوبية"); expect(p.lat).toBeGreaterThan(30); expect(p.names.some((n: any) => n.name === "قليوب البلد")).toBe(true);
    expect((await db.query<any>("select verification from attestations where population=100")).rows[0].verification).toBe("preliminary");
    await as("authenticated", A, "insert into places(id,name) values ('pend','معلق')"); expect((await as("anon", null, "select * from places where id='pend'")).rows.length).toBe(0);
    await expect(as("authenticated", A, "select approve_staged($1)", [id])).rejects.toThrow();
  });
  it("اعتماد الدفعة يترك المشتبه به", async () => { const pid = d.places[0].id; await as("authenticated", A, "insert into staged(batch,label,payload,match_place_id,warnings) values ('c','أ','{\"place\":{\"name\":\"أ\"}}',null,'{}'),('c','ب','{\"place\":{\"name\":\"ب\"}}',$1,'{}'),('c','ج','{\"place\":{\"name\":\"ج\"}}',null,'{تحذير}')", [pid]); expect((await as("authenticated", A, "select approve_batch('c') n")).rows[0].n).toBe(1); });
  it("التصويب يحفظ الأصل ويُسجَّل، والأخضر يشترط صورة", async () => {
    const a = d.attestations.find((x) => x.feddan != null)!; await as("authenticated", A, "select correct_field($1,'feddan','999','ص 1','أ.د. علي قطب')", [a.id]);
    expect((await db.query<any>("select * from corrections where attestation_id=$1 order by corrected_on desc", [a.id])).rows.some((c: any) => c.original === String(a.feddan) && c.corrected === "999")).toBe(true);
    expect((await db.query<any>("select actor from audit_log where row_id=$1 and action='UPDATE' limit 1", [a.id])).rows[0].actor).toBe(A);
    await expect(as("authenticated", A, "update attestations set verification='original', scan_url=null where id=$1", [a.id])).rejects.toThrow(/صورة/);
    await expect(as("authenticated", A, "select correct_field($1,'feddan','1','  ','x')", [a.id])).rejects.toThrow();
  });
  it("نسخة احتياطية", async () => { await as("service_role", null, "select make_snapshot()"); expect((await as("authenticated", A, "select counts from snapshots")).rows[0].counts.places).toBeGreaterThan(5000); });
});

describe("محمد رمزي، القليوبية", async () => {
  const mods = await Promise.all(["../data/source/ramzi-tukh.mjs", "../data/source/ramzi-shibin.mjs"].map((f) => import(f as string))); const extra = (await import("../data/generated/extra.json")).default as any; const { hydrate, ramziScan } = await import("../lib/hydrate.mjs"); const d = hydrate((await import("../data/generated/dataset.mjs")).default); const by = new Map(d.places.map((p) => [p.id, p])); const all: any = Object.assign({}, ...mods.map((m: any) => m.RAMZI));
  it("يغطي كل نواحي المركزين ولا يزيد عليها", () => { const n = (re: RegExp) => d.attestations.filter((a) => a.source_id === "ramzi" && /ق 2، ج 1/.test(a.page ?? "") && re.test(a.province ?? "")).map((a) => a.place_id); const t = n(/مركز طوخ/), s = n(/مركز شبين القناطر/); expect([t.length, s.length]).toEqual([46, 48]); expect(Object.keys(extra.ramzi).sort()).toEqual([...t, ...s].sort()); });
  it("كل صفحة لها صورة مثبتة، وكل أصل موجود وبلا دوران", () => { for (const m of mods as any[]) for (const [k, r] of Object.entries<any>(m.RAMZI)) { for (const p of r.p) expect(m.IMG[p]).toBe(p + (p <= 37 ? 44 : 46)); const seen = new Set([String(k)]); let x = r.from; while (x) { expect(by.has(`egl-${x}`), `${k} ← ${x}`).toBe(true); expect(seen.has(String(x))).toBe(false); seen.add(String(x)); x = all[x]?.from; } } });
  it("الأسماء القديمة قابلة للبحث ورابط الصورة صحيح", () => { expect(by.get("egl-140805")!.names.some((n) => n.name === "منية الشاميين" && n.source_id === "ramzi")).toBe(true); expect(d.attestations.find((a) => a.id === "egl-140801-Ramzī")!.scan_url).toBe(ramziScan(92)); expect(ramziScan(92)).toMatch(/_0092\.jp2\?ext=jpg$/); });
  it("شواهد سنهرة نُقلت كلها مع سجل تصويب، ولم يبق للخلوة شاهد قديم", () => { const old = (id: string) => d.attestations.filter((a) => a.place_id === id && a.era_id !== "modern").map((a) => a.id).sort(); expect(old("egl-140825")).toEqual([]); expect(old("egl-140828")).toEqual(["egl-140825-ID", "egl-140825-IG", "egl-140825-IM"]); expect(d.corrections.filter((c) => c.field === "place")).toHaveLength(3); expect(by.get("tuhfa-011-058")!.parts).toEqual(["egl-140828", "egl-140513"]); expect(by.has("mammati-160-148")).toBe(false); expect(extra.aliases["mammati-160-148"]).toBe("egl-140518"); });
  it("المحافظة من الرمز الرسمي لا من حدود مبسطة", async () => { const d = (await import("../data/generated/dataset.mjs")).default as { places: { id: string; governorate: string | null }[] }; const g = (id: string) => d.places.find((p) => p.id === id)?.governorate; expect(g("egl-270223")).toBe("قنا"); expect(g("egl-270501")).toBe("الأقصر"); expect(d.places.filter((p) => p.governorate === "الوادي الجديد").every((p) => p.id.startsWith("egl-32"))).toBe(true); });
});
