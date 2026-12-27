// يجلب نص «التحفة السنية» من واجهة ويكي مصدر ويستخرج قيودًا أولية (صفراء) للصفحات 15 فما بعدها.
// npm run harvest:tuhfa -- 15 200   → data/extra/tuhfa-auto.json  (يُراجع في Pull Request قبل الدمج)
import fs from "node:fs"; import { parseTuhfaPage } from "../lib/tuhfa-parser.ts";
const [from = 15, to = 200] = process.argv.slice(2).map(Number);
const T = "التحفة السنية بأسماء البلاد المصرية.pdf", F = encodeURIComponent(T.replace(/ /g, "_"));
const HEAD = /(?:الأعمال|الاعمال|ذكر أعمال|أعمال|ثغر)\s+(?:ال)?([\u0621-\u064A ]{3,24})/;
const places = [], attestations = [], texts = []; let province = "الشرقية";
for (let p = from; p <= to; p += 20) {
  const nums = Array.from({ length: Math.min(20, to - p + 1) }, (_, i) => p + i);
  const u = new URL("https://ar.wikisource.org/w/api.php"); u.search = new URLSearchParams({ action: "query", format: "json", formatversion: "2", prop: "revisions", rvprop: "content", rvslots: "main", titles: nums.map((n) => `صفحة:${T}/${n}`).join("|") });
  const r = await fetch(u, { headers: { "user-agent": "RawkEncyclopedia/1.0 (academic; github.com/profalikotb)" } });
  if (!r.ok) throw new Error(`Wikisource ${r.status}`);
  const pages = (await r.json()).query.pages.filter((x) => !x.missing).map((x) => ({ n: +x.title.split("/").pop(), c: x.revisions[0].slots.main.content })).sort((a, b) => a.n - b.n);
  for (const { n, c } of pages) {
    const heading = /\{\{وسط\|([\s\S]*?)\}\}/.exec(c)?.[1]; const h = heading && HEAD.exec(heading); if (h) province = h[1].trim();
    const { entries, level } = parseTuhfaPage(c), scan_url = `https://thumb.wikimedia.org/wikisource/ar/thumb/e/ed/${F}/page${n}-960px-x.pdf.jpg`;
    texts.push({ id: `tuhfa-${n}`, source_id: "tuhfa", page: n, content: entries.map((e) => `${e.name}: ${e.text}`).join("\n"), scan_url });
    entries.forEach((e, i) => {
      const id = `tuhfa-${String(n).padStart(3, "0")}-a${String(i + 1).padStart(2, "0")}`;
      places.push({ id, name: e.name, name_current: null, governorate: null, markaz: null, status: "undetermined", lat: null, lng: null, location_confidence: null, location_source_id: null, names: [e.name, ...e.aka].map((name, k) => ({ name, kind: k ? "alternative" : "principal", source_id: "tuhfa", ref: `ص ${n}` })), candidates: [], notes: null, review_state: "approved", external_id: null });
      const base = { place_id: id, year_ce: null, source_id: "tuhfa", page: String(n), province, feddan: null, rizaq: null, ibra: null, ibra_note: null, kharaj: null, population: null, holder: null, tenure: [], text: e.text, raw_text: e.text, uncertain: [], scan_url,
        note: [`استخراج آلي من ويكي مصدر (مستوى التدقيق ${level}/4)`, ...e.warnings].join("؛ ") };
      const add = (era_id, o, fields) => { const variants = e.variants.filter((v) => fields.includes(v.field)); attestations.push({ id: `${id}-${era_id}`, era_id, ...base, ...o, variants, verification: variants.length ? "conflict" : "preliminary" }); };
      if (e.feddan != null || e.rizaq != null || e.ibra == null) add("nasiri", { feddan: e.feddan, rizaq: e.rizaq }, ["feddan", "rizaq"]);
      if (e.ibra != null) add("mamluk-777", { ibra: e.ibra }, ["ibra"]);
      if (e.ibraNow != null || e.ibraNote) add("mamluk-880", { ibra: e.ibraNow, ibra_note: e.ibraNote }, []);
    });
  }
  console.log(`ص ${p}–${p + nums.length - 1}: ${places.length} قيدًا`); await new Promise((r) => setTimeout(r, 500));
}
fs.mkdirSync("data/extra", { recursive: true }); fs.writeFileSync("data/extra/tuhfa-auto.json", JSON.stringify({ places, attestations, texts }));
console.log(`تحذيرات: ${attestations.filter((a) => a.note.includes("؛")).length}`);
