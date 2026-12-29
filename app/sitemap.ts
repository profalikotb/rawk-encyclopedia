import type { MetadataRoute } from "next"; import { getStore } from "@/lib/data"; import { SITE } from "@/lib/site";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { data } = await getStore();
  return [...["", "/my-village", "/search", "/ask", "/map", "/maps", "/stats", "/fiscal", "/modern", "/reader", "/sources"].map((p) => ({ url: `${SITE}${p}`, priority: p ? 0.7 : 1 })), ...data.places.map((p) => ({ url: `${SITE}/place/${encodeURIComponent(p.id)}`, priority: 0.5 }))];
}
