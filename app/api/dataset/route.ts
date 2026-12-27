import { getStore } from "@/lib/data"; import seed from "@/data/generated/dataset.mjs"; import { hydrate } from "@/lib/hydrate.mjs";
export const dynamic = "force-dynamic";
/** ?table=places&from=0 — صفحات من 500 صف. seed=1 يعيد النسخة المضمّنة لتهيئة قاعدة البيانات. */
export async function GET(r: Request) {
  const t = new URL(r.url).searchParams, d = t.get("seed") ? hydrate(seed) : (await getStore()).data, table = t.get("table");
  if (!table) return Response.json({ version: d.version, tables: Object.fromEntries(Object.entries(d).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, (v as unknown[]).length])) });
  const l = (d as unknown as Record<string, unknown>)[table]; if (!Array.isArray(l)) return Response.json({ error: "جدول غير معروف" }, { status: 404 });
  const from = Math.max(0, Math.floor(Number(t.get("from")) || 0)); return Response.json(l.slice(from, from + 500));
}
