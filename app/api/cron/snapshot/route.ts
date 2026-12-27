import { cronGuard, service } from "@/lib/server-admin";
export const dynamic = "force-dynamic"; export const maxDuration = 60;
export async function GET(r: Request) { const no = cronGuard(r); if (no) return no; const { data, error } = await service().rpc("make_snapshot"); return error ? Response.json({ error: error.message }, { status: 500 }) : Response.json({ snapshot: data }); }
