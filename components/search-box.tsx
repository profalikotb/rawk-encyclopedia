"use client";
import { useEffect, useId, useRef, useState } from "react"; import { useRouter } from "next/navigation";
type S = { id: string; name: string; why: string | null; province: string | null };
export function SearchBox({ initial = "", big = false }: { initial?: string; big?: boolean }) {
  const [q, setQ] = useState(initial), [list, setList] = useState<S[]>([]), [open, setOpen] = useState(false), [i, setI] = useState(-1);
  const r = useRouter(), id = useId(), typed = useRef(false);
  useEffect(() => { if (!typed.current || q.trim().length < 2) { setList([]); return; } const c = new AbortController(); const t = setTimeout(() => fetch(`/api/suggest?q=${encodeURIComponent(q)}`, { signal: c.signal }).then((x) => x.json()).then((x) => { setList(x); setOpen(true); setI(-1); }).catch(() => {}), 160); return () => { clearTimeout(t); c.abort(); }; }, [q]);
  return (<form action="/search" role="search" className="relative flex gap-2" onSubmit={(e) => { if (open && i >= 0) { e.preventDefault(); r.push(`/place/${list[i].id}`); } }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
    <input name="q" value={q} onChange={(e) => { typed.current = true; setQ(e.target.value); }} className={`inp ${big ? "!min-h-14 !text-lg" : ""}`} placeholder="اسم القرية القديم أو الحديث، أو جزء منه" aria-label="ابحث في الموسوعة" autoComplete="off" role="combobox" aria-expanded={open && !!list.length} aria-controls={id} aria-activedescendant={i >= 0 ? `${id}-${i}` : undefined}
      onKeyDown={(e) => { if (!list.length) return; if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setI((x) => (x + 1) % list.length); } if (e.key === "ArrowUp") { e.preventDefault(); setI((x) => (x <= 0 ? list.length - 1 : x - 1)); } if (e.key === "Escape") setOpen(false); }} />
    <button className={`btn btn-p ${big ? "!min-h-14 !px-6" : ""}`}>بحث</button>
    {open && !!list.length && <ul id={id} role="listbox" className="absolute inset-x-0 top-full z-50 mt-1 border border-line bg-card text-ink shadow-lg">{list.map((s, k) => <li key={s.id} id={`${id}-${k}`} role="option" aria-selected={k === i}><a tabIndex={-1} href={`/place/${s.id}`} onMouseDown={(e) => e.preventDefault()} className={`block px-3 py-2 no-underline ${k === i ? "bg-sunk" : ""}`}><b className="font-medium">{s.name}</b> <span className="text-sm text-mute">{s.why ?? s.province}</span></a></li>)}</ul>}
  </form>);
}
