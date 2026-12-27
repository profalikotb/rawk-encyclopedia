// يجلب جداول EGYLandscape وطبقاتها ويحوّلها إلى data/extra/egylandscape.json وطبقات GeoJSON في public/layers.
// الترخيص CC BY-NC-SA: يُحفظ الإسناد والاستخدام غير التجاري. راجع LICENSE-DATA.md
import fs from "node:fs"; import Papa from "papaparse"; import shp from "shpjs"; import { fromEgyLandscape } from "../lib/egylandscape.ts";
const B = "https://egylandscape.huma-num.fr/Downloads/";
const get = async (f) => { const r = await fetch(B + encodeURIComponent(f).replace(/%28/g, "(").replace(/%29/g, ")")); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r; };
const csv = async (f) => Papa.parse((await (await get(f)).text()).replace(/^\uFEFF/, ""), { header: true, delimiter: ";", skipEmptyLines: true }).data;
const toponyms = await csv("EGYLandscapeWebGIS_ToponymsTable.csv"), unlocated = await csv("EGYLandscapeWebGIS_UnlocatedPlacesTable.csv");
if (!toponyms[0]?.PlaceID || !("PNameAR" in toponyms[0])) throw new Error("تغيّر مخطط الجدول: أعمدة PlaceID/PNameAR غير موجودة");
const geo = async (f) => { try { const g = await shp(await (await get(f)).arrayBuffer()); return Array.isArray(g) ? g[0] : g; } catch (e) { console.warn("تعذرت الطبقة", f, e.message); return null; } };
const pts = new Map(); for (const f of (await geo("EGYLandscapeWebGIS_Toponyms.zip"))?.features ?? []) { const id = f.properties.PlaceID ?? f.properties.PLACEID ?? f.properties.placeid; if (id && f.geometry?.type === "Point") pts.set(String(id).trim(), f.geometry.coordinates); }
const rows = [...toponyms.map((r) => fromEgyLandscape(r, false, pts.get(r.PlaceID?.trim()))), ...unlocated.map((r) => fromEgyLandscape(r, true))].filter(Boolean);
const out = { places: rows.map((r) => ({ ...r.place, review_state: "approved" })), attestations: rows.flatMap((r) => r.attestations) };
fs.mkdirSync("data/extra", { recursive: true }); fs.mkdirSync("public/layers", { recursive: true });
fs.writeFileSync("data/extra/egylandscape.json", JSON.stringify(out));
const round = (c) => (typeof c[0] === "number" ? [+c[0].toFixed(4), +c[1].toFixed(4)] : c.map(round));
const defs = JSON.parse(fs.readFileSync("data/layers.json", "utf8"));
for (const [f, id, name] of [["EGYLandscapeWebGIS_VillagesBoundaries(c.1913).zip", "villages-1913", "حدود القرى نحو 1913م"], ["EGYLandscapeWebGIS_Nile(c.1913).zip", "nile-1913", "مجرى النيل نحو 1913م"]]) {
  const g = await geo(f); if (!g) continue; for (const x of g.features) if (x.geometry) x.geometry.coordinates = round(x.geometry.coordinates);
  fs.writeFileSync(`public/layers/${id}.geojson`, JSON.stringify(g));
  if (!defs.some((d) => d.id === id)) defs.push({ id, name, type: "geojson", url: `/layers/${id}.geojson`, attribution: "EGYLandscape (CC BY-NC-SA)" });
}
fs.writeFileSync("data/layers.json", JSON.stringify(defs, null, 1) + "\n");
console.log(`أماكن ${out.places.length} | منها بإحداثيات ${out.places.filter((p) => p.lat != null).length} | شهادات ${out.attestations.length}`);
