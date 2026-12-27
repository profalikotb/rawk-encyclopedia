import { getStore } from "@/lib/data"; import { MapTabs } from "@/components/map-tabs"; import type { LayerDef } from "@/components/atlas-map"; import custom from "@/data/layers.json";
export const metadata = { title: "الخريطة" }; export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const { data: d } = await getStore();
  return (<div className="grid gap-4"><h1 className="text-2xl font-semibold">أطلس القرى</h1><MapTabs eras={d.eras} layers={custom as LayerDef[]} start={view === "people" || view === "explore" ? view : "time"} />
    <section><h2 className="text-lg">خرائط تاريخية خارجية</h2><ul className="mt-1 list-disc ps-5"><li><a className="text-lapis underline" target="_blank" rel="noreferrer" href="https://www.davidrumsey.com/luna/servlet/detail/RUMSEY~8~1~291577~90062910:Composite--Sheets-1-47">خرائط وصف مصر، نحو 1800م</a></li><li><a className="text-lapis underline" target="_blank" rel="noreferrer" href="/maps">أطلس مصلحة المساحة 1:50000، نحو 1914م، فوق الخريطة الحديثة</a></li><li><a className="text-lapis underline" target="_blank" rel="noreferrer" href="https://egylandscape.huma-num.fr/map.html">خريطة EGYLandscape</a></li></ul><p className="mt-2 max-w-[70ch] text-sm text-mute">لا توجد حدود رقمية للأقاليم القديمة. اختر عصرًا وإقليمًا لترى امتداد نواحيه مقابل حدود المحافظات الحديثة.</p></section></div>);
}
