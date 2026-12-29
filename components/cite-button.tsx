"use client";
import { useState } from "react";
/** مرجع البطاقة: يذكر المصدر الأصلي مع الموسوعة، لأن الموسوعة ناقلة عنه. */
export function CiteButton({ name, id, version, sources }: { name: string; id: string; version: string; sources: string[] }) {
  const [open, setOpen] = useState(false), [done, setDone] = useState(""), [t, setT] = useState({ ar: "", bib: "" });
  const show = () => { const d = new Date(), z = (n: number) => String(n).padStart(2, "0"), day = `${z(d.getDate())}/${z(d.getMonth() + 1)}/${d.getFullYear()}`, iso = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`, url = `${location.origin}/place/${encodeURIComponent(id)}`;
    setT({ ar: `«${name}»، الموسوعة التاريخية والجغرافية للبلاد المصرية، المعرّف ${id}، إصدار البيانات ${version}. ${url} (اطُّلع عليه ${day}).${sources.length ? ` نقلًا عن: ${sources.join("؛ ")}.` : ""}`, bib: `@misc{${id.replace(/[^\w-]/g, "")},\n  title = {${name}},\n  howpublished = {الموسوعة التاريخية والجغرافية للبلاد المصرية},\n  note = {المعرّف ${id}، إصدار البيانات ${version}${sources.length ? `. نقلًا عن: ${sources.join("؛ ")}` : ""}},\n  url = {${url}},\n  urldate = {${iso}}\n}` }); setOpen(!open); setDone(""); };
  const copy = async (k: "ar" | "bib") => { try { await navigator.clipboard.writeText(t[k]); setDone(k === "ar" ? "نُسخ المرجع." : "نُسخ بصيغة BibTeX."); } catch { setDone("تعذر النسخ. حدد النص وانسخه."); } };
  return (<><button className="btn no-print" aria-expanded={open} onClick={show}>استشهد</button>{open && <div className="panel no-print order-last w-full basis-full"><p className="select-all break-words">{t.ar}</p><div className="mt-3 flex flex-wrap items-center gap-2"><button className="btn btn-p" onClick={() => copy("ar")}>انسخ المرجع</button><button className="btn" onClick={() => copy("bib")}>انسخ BibTeX</button><span role="status" className="text-sm text-mute">{done}</span></div></div>}</>);
}
