"use client";
import { useEffect, useRef, useState } from "react"; import L from "leaflet"; import { STATUS } from "@/lib/labels"; import type { PlaceStatus } from "@/lib/types";
export interface Pt { id: string; name: string; lat: number; lng: number; known: boolean; first: 0 | 1 | 2; where: string; status: PlaceStatus }
export interface LayerDef { id: string; name: string; type: "geojson" | "tiles"; url: string; attribution: string }
export const FIRST = ["ابن مماتي أو النابلسي", "ابن دقماق أو ابن الجيعان", "المصادر الحديثة فقط"], FIRST_VAR = ["--s2", "--s1", "--v-missing"];
const css = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(); const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export default function AtlasMap({ points, mini = false, layers = [] }: { points: Pt[]; mini?: boolean; layers?: LayerDef[] }) {
  const el = useRef<HTMLDivElement>(null), map = useRef<L.Map | null>(null), grp = useRef<L.LayerGroup | null>(null), [ready, setReady] = useState(false);
  useEffect(() => {
    const m = L.map(el.current!, { center: [30.2, 31.2], zoom: 7, scrollWheelZoom: !mini, renderer: L.canvas({ tolerance: 9, padding: 0.3 }) }); map.current = m;
    const osm = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m);
    if (!mini) {
      const ctl = L.control.layers({ "خريطة حديثة": osm, "بلا خلفية": L.layerGroup() }, {}, { collapsed: innerWidth < 768, position: "topleft" }).addTo(m); L.control.scale({ imperial: false }).addTo(m);
      const geo = (url: string, name: string, attribution: string, style: L.PathOptions, on: boolean) => { const g = L.geoJSON(undefined, { style, attribution, interactive: false }); let done = false; const load = () => { if (done) return; done = true; fetch(url).then((r) => { if (!r.ok) throw 0; return r.json(); }).then((j) => { g.addData(j); g.bringToBack(); }).catch(() => { done = false; }); }; g.on("add", load); ctl.addOverlay(g, name); if (on) g.addTo(m); };
      geo("/governorates.geojson", "حدود المحافظات الحديثة", "geoBoundaries / OSM (ODbL)", { color: css("--lapis"), weight: 1.3, fill: false }, true);
      for (const l of layers) l.type === "tiles" ? ctl.addOverlay(L.tileLayer(l.url, { attribution: l.attribution, opacity: 0.8 }), l.name) : geo(l.url, l.name, l.attribution, { color: css("--gold"), weight: 1, fill: false }, false);
    }
    grp.current = L.layerGroup().addTo(m); setReady(true); return () => { m.remove(); map.current = null; };
  }, [mini, layers]);
  useEffect(() => { const m = map.current, g = grp.current; if (!m || !g || !ready) return; g.clearLayers(); const many = points.length > 400, cols = FIRST_VAR.map(css), ring = css("--card");
    for (const p of [...points].sort((a, b) => b.first - a.first)) { const c = cols[p.first]; L.circleMarker([p.lat, p.lng], { radius: many ? 4 : 7, color: p.known ? ring : c, weight: p.known ? (many ? 0.7 : 1.5) : 2.5, dashArray: p.known ? undefined : "3 3", fillColor: c, fillOpacity: p.known ? 0.92 : 0.12 }).bindPopup(() => `<b style="font-size:1.05rem">${esc(p.name)}</b><br>${esc(p.where)}<br>${STATUS[p.status]}${p.known ? "" : "<br>موقع مرشح لتشابه الاسم، غير مثبت"}${mini ? "" : `<br><a href="/place/${encodeURIComponent(p.id)}">افتح البطاقة</a>`}`).addTo(g); }
    if (points.length) m.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])).pad(0.05), { maxZoom: 12, animate: false }); }, [points, ready, mini]);
  return <div ref={el} className="h-full w-full" role="application" aria-label="خريطة القرى" />;
}
