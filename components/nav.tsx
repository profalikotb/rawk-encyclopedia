"use client";
import Link from "next/link"; import { usePathname } from "next/navigation"; import { useEffect, useRef, useState } from "react";
const L = [["/my-village", "قريتي"], ["/search", "البحث"], ["/map", "الخريطة"], ["/modern", "السكان"], ["/sources", "المصادر"]], M = [["/ask", "اسأل الموسوعة"], ["/maps", "خرائط 1914 واليوم"], ["/reader", "نص التحفة السنية"], ["/fiscal", "السجل المالي"], ["/stats", "الإحصاءات"]];
export function Nav() {
  const p = usePathname(), [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null); const is = (h: string) => p === h || p.startsWith(`${h}/`), more = M.find(([h]) => is(h));
  useEffect(() => setOpen(false), [p]);
  useEffect(() => { if (!open) return; const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }, esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); }; addEventListener("pointerdown", out); addEventListener("keydown", esc); return () => { removeEventListener("pointerdown", out); removeEventListener("keydown", esc); }; }, [open]);
  const item = (on: boolean) => `flex min-h-11 items-center border-b-[3px] px-2 text-[.95rem] whitespace-nowrap no-underline md:px-3 ${on ? "border-lapis font-semibold text-lapis" : "border-transparent"}`;
  const flip = () => { const d = document.documentElement; const t = d.dataset.theme === "dark" ? "light" : "dark"; d.dataset.theme = t; try { localStorage.setItem("theme", t); } catch {} };
  return (<header className="no-print sticky top-0 z-[1100] border-b-[3px] border-double border-gold-line bg-card" style={{ paddingTop: "env(safe-area-inset-top)" }}>
    <div className="wrap flex flex-wrap items-center gap-x-5 md:flex-nowrap"><Link href="/" className="shrink-0 py-2 font-kufi text-lg font-semibold no-underline">موسوعة البلاد المصرية</Link>
      <button onClick={flip} className="ms-auto grid h-11 w-11 shrink-0 place-items-center text-xl md:order-3" aria-label="تبديل الوضع الليلي والنهاري"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" /></svg></button>
      <nav className="-mx-2 flex w-[calc(100%+1rem)] justify-between md:order-2 md:mx-0 md:w-auto md:flex-1 md:justify-start">{L.map(([h, t]) => <Link key={h} href={h} aria-current={is(h) ? "page" : undefined} className={item(is(h))}>{t}</Link>)}
        <div ref={box} className="relative"><button className={`${item(!!more)} gap-1`} aria-expanded={open} aria-controls="nav-more" onClick={() => setOpen(!open)}>المزيد<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden className={open ? "rotate-180" : ""}><path d="M2 4l4 4 4-4" /></svg></button>
          {open && <ul id="nav-more" className="absolute end-0 top-full z-10 min-w-52 rounded border border-line bg-card py-1 shadow-lg md:start-0 md:end-auto">{M.map(([h, t]) => <li key={h}><Link href={h} onClick={() => setOpen(false)} aria-current={is(h) ? "page" : undefined} className={`flex min-h-11 items-center px-4 no-underline hover:bg-sunk ${is(h) ? "font-semibold text-lapis" : ""}`}>{t}</Link></li>)}</ul>}</div></nav>
    </div></header>);
}
