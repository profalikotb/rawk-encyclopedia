"use client";
import { useEffect, useMemo, useRef, useState } from "react"; import L from "leaflet"; import { STATUS, VERIF } from "@/lib/labels"; import type { PlaceStatus, Verification } from "@/lib/types";
export interface Pt { id: string; name: string; lat: number; lng: number; kind: "known" | "candidate"; province: string; eras: string[]; status: PlaceStatus; v: Verification }
export interface LayerDef { id: string; name: string; type: "geojson" | "tiles"; url: string; attribution: string }
const css = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export default function AtlasMap({ points, mini = false, layers = [] }: { points: Pt[]; mini?: boolean; layers?: LayerDef[] }) {
  const el = useRef<HTMLDivElement>(null), map = useRef<L.Map | null>(null), grp = useRef<L.LayerGroup | null>(null), [ready, setReady] = useState(false); const provs = useMemo(() => [...new Set(points.map((p) => p.province))].sort(), [points]);
  useEffect(() => {
    const m = L.map(el.current!, { center: [30.2, 31.2], zoom: 9, scrollWheelZoom: !mini, preferCanvas: true, zoomControl: true }); map.current = m;
    const osm = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m); grp.current = L.layerGroup().addTo(m);
    if (!mini) {
      const ctl = L.control.layers({ "خريطة حديثة": osm, "بلا خلفية": L.layerGroup() }, {}, { collapsed: innerWidth < 768, position: "topleft" }).addTo(m); L.control.scale({ imperial: false }).addTo(m);
      const geo = (url: string, name: string, attribution: string, style: L.PathOptions, on: boolean) => { const g = L.geoJSON(undefined, { style, attribution, interactive: false }); let done = false; const load = () => { if (done) return; done = true; fetch(url).then((r) => { if (!r.ok) throw 0; return r.json(); }).then((j) => g.addData(j)).catch(() => { done = false; }); }; g.on("add", load); ctl.addOverlay(g, name); if (on) g.addTo(m); };
      geo("/governorates.geojson", "حدود المحافظات الحديثة", "geoBoundaries / OSM (ODbL)", { color: css("--lapis"), weight: 1.5, fillOpacity: 0.03 }, true);
      for (const l of layers) l.type === "tiles" ? ctl.addOverlay(L.tileLayer(l.url, { attribution: l.attribution, opacity: 0.8 }), l.name) : geo(l.url, l.name, l.attribution, { color: css("--gold"), weight: 1, fillOpacity: 0.04, dashArray: "4 3" }, false);
    }
    setReady(true); return () => { m.remove(); map.current = null; };
  }, [mini, layers]);
  useEffect(() => { const m = map.current, g = grp.current; if (!m || !g || !ready) return; g.clearLayers();
    for (const p of points) { const c = css(["--s1", "--s2", "--s3"][provs.indexOf(p.province)] ?? "--v-missing"), known = p.kind === "known"; L.circleMarker([p.lat, p.lng], { radius: known ? 7 : 8, color: known ? css("--card") : c, weight: known ? 1.5 : 2.5, dashArray: known ? undefined : "3 3", fillColor: c, fillOpacity: known ? 0.95 : 0.12 }).bindTooltip(esc(p.name), { direction: "top" }).bindPopup(`<b style="font-size:1.05rem">${esc(p.name)}</b><br>${esc(p.province)}، ${STATUS[p.status]}<br>${known ? VERIF[p.v].label : "موقع مرشح لتشابه الاسم، غير مثبت"}${mini ? "" : `<br><a href="/place/${encodeURIComponent(p.id)}">افتح البطاقة</a>`}`).addTo(g); }
    if (points.length) m.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])).pad(0.25), { maxZoom: mini ? 11 : 12, animate: false }); }, [points, provs, ready, mini]);
  return <div ref={el} className="h-full w-full" role="application" aria-label="خريطة القرى" />;
}
