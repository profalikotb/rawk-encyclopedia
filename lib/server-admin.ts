import "server-only"; import { createClient } from "@supabase/supabase-js"; import { timingSafeEqual } from "node:crypto";
export const service = () => createClient<any>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
export function cronGuard(r: Request): Response | null {
  const s = process.env.CRON_SECRET, h = r.headers.get("authorization") ?? ""; const a = Buffer.from(h), b = Buffer.from(`Bearer ${s}`);
  if (!s || a.length !== b.length || !timingSafeEqual(a, b)) return Response.json({ error: "غير مصرح" }, { status: 401 });
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return Response.json({ error: "قاعدة البيانات غير مهيأة" }, { status: 503 }); return null;
}
