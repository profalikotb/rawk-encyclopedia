import { getStore } from "@/lib/data"; import { hasPoint } from "@/lib/labels"; import { mask } from "@/lib/steps";
export const dynamic = "force-dynamic";
/** نقاط الخريطة مضغوطة: التبعية مفهرسة، وe أول عصر موثق (0 ابن مماتي/النابلسي، 1 مملوكي، 2 حديث فقط). */
export async function GET() {
  const { index, data } = await getStore(); const provs: string[] = [], ix = new Map<string, number>(), eras = data.eras.map((e) => e.id);
  const pv = (s: string) => { if (!ix.has(s)) { ix.set(s, provs.length); provs.push(s); } return ix.get(s)!; };
  const rows = index.rows.map(({ place: p, atts }) => {
    const c = p.candidates.find((x) => x.state === "proposed"), ids = new Set(atts.map((a) => a.era_id)), pt = hasPoint(p);
    return { i: p.id, n: p.name, a: pt ? +p.lat.toFixed(5) : c?.lat, o: pt ? +p.lng.toFixed(5) : c?.lng, k: pt ? 1 : 0, s: p.status, g: p.governorate, m: mask(atts), p: atts.find((a) => a.population != null)?.population ?? undefined, e: ids.has("salahi") || ids.has("nabulusi-642") ? 0 : atts.some((a) => a.era_id !== "modern") ? 1 : 2, t: atts.filter((a) => a.province).map((a) => [eras.indexOf(a.era_id), pv(a.province!.split("، ")[0])]), r: [...ids].map((x) => eras.indexOf(x)) };
  });
  return Response.json({ provs, eras, rows }, { headers: { "Cache-Control": "public, max-age=300, s-maxage=600" } });
}
