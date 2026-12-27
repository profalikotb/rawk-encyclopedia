import "server-only";
import { createClient } from "@supabase/supabase-js";
import seed from "@/data/generated/dataset.mjs";
import { hydrate } from "./hydrate.mjs";
import { buildIndex, type Index } from "./search";
import type { Dataset } from "./types";
const TTL = 60_000;
type Store = { at: number; data: Dataset; index: Index; origin: "db" | "static" };
let cache: Store | null = null;
let inflight: Promise<Store> | null = null;
export const dbConfigured = () => !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export async function fetchAll(client: ReturnType<typeof createClient<any>>, table: string, order = "id"): Promise<any[]> {
  const out: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await client.from(table).select("*").order(order).range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message}`);
    out.push(...data); if (data.length < 1000) return out;
  }
}
async function load(): Promise<Store> {
  const fallback = hydrate(seed);
  let data = fallback; let origin: "db" | "static" = "static";
  if (dbConfigured()) {
    try {
      const c = createClient<any>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false }, global: { fetch: (u, o) => fetch(u, { ...o, cache: "no-store", signal: AbortSignal.timeout(8000) }) } });
      const [sources, eras, places, attestations, corrections, texts, totals] = await Promise.all([fetchAll(c, "sources"), fetchAll(c, "eras", "sort"), fetchAll(c, "places"), fetchAll(c, "attestations"), fetchAll(c, "corrections"), fetchAll(c, "texts"), fetchAll(c, "province_totals", "province")]);
      if (places.length) { data = { version: new Date().toISOString(), sources, eras, places, attestations, corrections, texts, provinceTotals: totals }; origin = "db"; }
    } catch (e) {
      console.error("تعذرت قراءة قاعدة البيانات؛ تُعرض آخر نسخة متاحة", e);
      if (cache) { cache.at = Date.now(); return cache; }
    }
  }
  cache = { at: Date.now(), data, index: buildIndex(data), origin };
  return cache;
}
export async function getStore() {
  if (cache && Date.now() - cache.at < TTL) return cache;
  inflight ??= load().finally(() => { inflight = null; });
  if (cache) return cache; // تُعرض النسخة السابقة فورًا ريثما تُحدَّث
  return inflight;
}
