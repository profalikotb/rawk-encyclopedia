"use client";
import Link from "next/link"; import { usePathname } from "next/navigation";
const L = [["/my-village", "قريتي"], ["/search", "البحث"], ["/ask", "اسأل"], ["/map", "الخريطة"], ["/maps", "خرائط 1914"], ["/stats", "الإحصاءات"], ["/fiscal", "السجل المالي"], ["/modern", "السكان والتقسيم"], ["/reader", "نص التحفة"], ["/sources", "المكتبة والمنهج"]];
export function Nav() {
  const p = usePathname();
  const flip = () => { const d = document.documentElement; const t = d.dataset.theme === "dark" ? "light" : "dark"; d.dataset.theme = t; try { localStorage.setItem("theme", t); } catch {} };
  return (<header className="no-print sticky top-0 z-[1100] border-b-[3px] border-double border-gold-line bg-card" style={{ paddingTop: "env(safe-area-inset-top)" }}>
    <div className="wrap flex flex-wrap items-center gap-x-5 md:flex-nowrap"><Link href="/" className="shrink-0 py-2 font-kufi text-lg font-semibold no-underline">موسوعة البلاد المصرية</Link>
      <button onClick={flip} className="ms-auto grid h-11 w-11 shrink-0 place-items-center text-xl md:order-3" aria-label="تبديل الوضع الليلي والنهاري"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" /></svg></button>
      <nav className="-mx-4 flex w-[calc(100%+2rem)] overflow-x-auto px-3 md:order-2 md:mx-0 md:w-auto md:min-w-0 md:flex-1 md:px-0">{L.map(([h, t]) => { const on = (p === h || p.startsWith(`${h}/`)); return <Link key={h} href={h} aria-current={on ? "page" : undefined} className={`flex min-h-11 items-center border-b-[3px] px-2.5 text-[.95rem] whitespace-nowrap no-underline ${on ? "border-lapis font-semibold text-lapis" : "border-transparent"}`}>{t}</Link>; })}</nav>
    </div></header>);
}
