import extra from "@/data/generated/extra.json"; import { Num } from "@/components/ui"; import { ModernTables } from "@/components/modern-tables";
export const metadata = { title: "السكان والتقسيم الإداري" };
export default function Page() {
  const A = extra.fiscal.audit as any[], S = new Map(extra.fiscal.censusSources as [string, string][]), max = Math.max(...A.map((r) => r[4]));
  return (<div className="grid gap-6"><h1 className="text-2xl font-semibold">السكان والتقسيم الإداري الحديث</h1><section><h2 className="text-xl">تعداد 2017 في خمس محافظات</h2><ul className="mt-3 grid gap-2">{A.map((r) => <li key={r[0]} className="grid grid-cols-[6.5rem_1fr_6rem] items-center gap-3"><a className="text-lapis underline" href={S.get(r[0])} target="_blank" rel="noreferrer">{r[0]}</a><span className="h-3 bg-sunk"><span className="block h-full rounded-e bg-[var(--s1)]" style={{ width: `${(r[4] / max) * 100}%` }} /></span><Num n={r[4]} /></li>)}</ul><p className="mt-2 max-w-[75ch] text-sm text-mute">نقل ثانوي لبيانات الجهاز المركزي، ومجموع القرى يطابق إجمالي كل محافظة. المحافظات الأخرى غير متاحة بعد.</p></section><ModernTables /></div>);
}
