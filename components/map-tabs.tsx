"use client";
import { useEffect, useState } from "react"; import { MapExplorer, type PointData } from "./map-explorer"; import { TimeMap } from "./time-map"; import { PopMap } from "./pop-map"; import type { LayerDef } from "./atlas-map"; import type { Era } from "@/lib/types";
const T = [["time", "عبر الزمن"], ["people", "السكان"], ["explore", "بحث وفلاتر"]] as const; type K = (typeof T)[number][0];
export function MapTabs({ eras, layers, start }: { eras: Era[]; layers: LayerDef[]; start: K }) {
  const [k, setK] = useState<K>(start), [d, setD] = useState<PointData | null>(null), [err, setErr] = useState(false);
  const load = () => { setErr(false); fetch("/api/points").then((r) => { if (!r.ok) throw 0; return r.json(); }).then(setD).catch(() => setErr(true)); }; useEffect(load, []);
  const pick = (x: K) => { setK(x); history.replaceState(null, "", `/map?view=${x}`); };
  return (<div className="grid gap-4"><div role="tablist" aria-label="طريقة العرض" className="flex border-b border-line">{T.map(([x, l]) => <button key={x} role="tab" aria-selected={k === x} onClick={() => pick(x)} className={`min-h-11 border-b-[3px] px-4 ${k === x ? "border-lapis font-semibold text-lapis" : "border-transparent"}`}>{l}</button>)}</div>
    {k === "explore" ? <MapExplorer eras={eras} layers={layers} d={d} err={err} load={load} /> : !d ? <p className="grid min-h-80 place-items-center text-mute">{err ? <button className="btn" onClick={load}>تعذر تحميل المواقع. أعد المحاولة</button> : "تُحمَّل المواقع…"}</p> : k === "time" ? <TimeMap rows={d.rows} /> : <PopMap rows={d.rows} />}</div>);
}
