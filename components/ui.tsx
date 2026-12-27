import Link from "next/link"; import { VERIF } from "@/lib/labels"; import { fmt } from "@/lib/arabic"; import type { Hit } from "@/lib/search"; import type { Verification } from "@/lib/types";
export const Badge = ({ v }: { v: Verification }) => <span className="vb" style={{ "--c": `var(--v-${v})` } as React.CSSProperties} title={VERIF[v].long}><i aria-hidden>{VERIF[v].icon}</i>{VERIF[v].label}</span>;
export const Num = ({ n }: { n: number | null | undefined }) => (n == null ? <span className="text-mute">—</span> : <span className="num">{fmt(n)}</span>);
export function HitRow({ h }: { h: Hit }) {
  return (<li className="border-b border-line last:border-0"><Link href={`/place/${h.place.id}`} className="grid gap-1 px-1 py-3 no-underline hover:bg-sunk md:grid-cols-[1.4fr_1fr_repeat(2,7rem)_8rem] md:items-center md:gap-4">
    <span className="min-w-0"><span className="text-lg font-semibold">{h.place.name}</span>{h.why && <span className="block text-sm text-gold">{h.why}</span>}</span>
    <span className="text-sm text-mute">{h.province ?? "إقليم غير مثبت"}{h.place.governorate ? `، محافظة ${h.place.governorate} حاليًا` : ""}</span>
    <span className="flex gap-4 text-sm md:contents"><span><span className="text-mute md:hidden">المساحة </span><Num n={h.feddan} /></span><span><span className="text-mute md:hidden">العبرة </span><Num n={h.ibra} /></span></span>
    <Badge v={h.verification} /></Link></li>);
}
