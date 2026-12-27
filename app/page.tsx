import Link from "next/link"; import { getStore } from "@/lib/data"; import { fmt } from "@/lib/arabic"; import { VillagePicker } from "@/components/village-picker"; import { SearchBox } from "@/components/search-box"; import { Badge } from "@/components/ui"; import { isHistoric, placeVerification } from "@/lib/labels";
export const dynamic = "force-dynamic";
export default async function Home() {
  const { data: d, index } = await getStore();
  const sample = index.rows.find((r) => r.place.id === "egl-140801") ?? index.rows.find((r) => r.atts.some((x) => x.text))!; const a = sample?.atts.filter((x) => x.text) ?? [];
  const hist = index.rows.filter((r) => isHistoric(r.atts)).length, mam = index.rows.filter((r) => r.atts.some((x) => x.era_id === "salahi")).length;
  return (<div className="grid gap-10">
    <section className="-mx-4 -mt-6 px-4 py-12 text-white md:px-10" style={{ background: "var(--hero)" }}>
      <h1 className="text-3xl font-semibold md:text-5xl">الموسوعة التاريخية والجغرافية للبلاد المصرية</h1>
      <p className="mt-3 max-w-[46ch] text-lg text-[#d5deeb]">من الروك الصلاحي إلى العصر الحديث</p>
      <div className="mt-7 max-w-2xl"><SearchBox big /></div><p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[#d5deeb]"><Link className="underline" href="/ask">اسأل الموسوعة سؤالًا</Link><Link className="underline" href="/maps">قارن خرائط 1914 باليوم</Link></p>
      <p className="mt-4 text-[#d5deeb]"><span className="num">{fmt(d.places.length)}</span> موضعًا، منها <span className="num">{fmt(hist)}</span> في مصادر أيوبية ومملوكية، و<span className="num">{fmt(mam)}</span> عند ابن مماتي قرب زمن صلاح الدين.</p>
    </section>
    <section className="grid gap-6 md:grid-cols-[1.15fr_1fr]"><div className="panel"><h2 className="text-2xl">قريتي</h2><p className="mt-1 mb-3">اسمها القديم، وأقدم ذكر لها، وسكانها، وبطاقة مصورة للمشاركة.</p><VillagePicker /></div>
      <div className="grid gap-3">{[["time", "الخريطة عبر الزمن", "شغّل العرض من 572هـ إلى 2017 وتابع ظهور القرى واندثارها."], ["people", "خريطة السكان", "دوائر بحجم عدد السكان في تعداد 2017، لكل محافظة أو للجمهورية."]].map(([v, t, s]) => <Link key={v} href={`/map?view=${v}`} className="panel block no-underline hover:border-lapis"><h2 className="text-xl text-lapis">{t}</h2><p className="mt-1">{s}</p></Link>)}</div></section>
    {sample && <section className="grid gap-6 md:grid-cols-[1.15fr_1fr] md:items-start">
      <article className="ledger"><h2 className="orn text-center font-sans! text-xl font-semibold">{sample.place.id === "egl-140801" ? "طوخ مجول، وهي طوخ اليوم" : sample.place.name}</h2><p className="naskh mt-3">{a[0]?.text}</p><div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-sm"><span className="text-mute">التحفة السنية، ص {a[0]?.page}</span><Badge v={placeVerification(a)} /><Link className="btn" href={`/place/${sample.place.id}`}>افتح البطاقة</Link></div></article>
      <div><h2 className="text-2xl">كيف يُقرأ القيد</h2><p className="mt-2 max-w-[60ch]">القيد الواحد يجمع ثلاثة أزمنة: المساحة من الروك الناصري سنة 715هـ، و«كانت» لعهد الأشرف شعبان سنة 777هـ، و«الآن» لعصر المؤلف نحو سنة 880هـ. تفصل الموسوعة بينها ولا تجمعها في رقم واحد.</p>
        <p className="mt-3 max-w-[60ch]">والعبرة تقدير لدخل الناحية بالدينار الجيشي، وليست خراجًا حُصِّل فعلًا.</p></div></section>}
    <section><h2 className="text-2xl">الروكات والسجلات</h2><ol className="mt-3 border-t border-line">{d.eras.map((e) => { const n = new Set(d.attestations.filter((x) => x.era_id === e.id).map((x) => x.place_id)).size; return (<li key={e.id} className="grid gap-1 border-b border-line py-4 md:grid-cols-[13rem_1fr_8rem] md:gap-5"><div><h3 className="text-lg font-medium">{e.name}</h3><p className="text-sm text-mute">{e.ah} / {e.ce}</p></div><p className="max-w-[65ch]">{e.note}</p><p className="md:text-end">{n ? <Link href={`/search?era=${e.id}`} className="text-lapis underline"><span className="num">{fmt(n)}</span> سجل</Link> : <span className="text-mute">لا سجلات بعد</span>}</p></li>); })}</ol></section>
  </div>);
}
