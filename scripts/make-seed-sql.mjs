import fs from "node:fs"; import { hydrate } from "../lib/hydrate.mjs";
const d = hydrate(JSON.parse(fs.readFileSync(new URL("../data/generated/dataset.json", import.meta.url), "utf8")));
const T = { sources: d.sources, eras: d.eras, province_totals: d.provinceTotals, places: d.places, attestations: d.attestations, corrections: d.corrections, texts: d.texts };
let out = "-- مولّد آليًا: npm run seed:sql — إعادة التنفيذ آمنة ولا تستبدل سجلًا قائمًا\n";
for (const [t, rows] of Object.entries(T)) {
  const cols = [...new Set(rows.flatMap(Object.keys))].join(", ");
  for (let i = 0; i < rows.length; i += 200) out += `insert into public.${t} (${cols}) select ${cols} from jsonb_populate_recordset(null::public.${t}, '${JSON.stringify(rows.slice(i, i + 200)).replace(/'/g, "''")}'::jsonb) on conflict do nothing;\n`;
}
fs.writeFileSync(new URL("../supabase/seed.sql", import.meta.url), out); console.log("supabase/seed.sql", (out.length / 1024).toFixed(0), "KB");
