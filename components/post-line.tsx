import Link from "next/link"; import type { Post } from "@/lib/post";
export function PostLine({ p }: { p: Post }) {
  if ("own" in p) return <><p><b className="num text-2xl">{p.own.code}</b></p><p className="text-mute">مكتب بريد {p.own.office}{p.own.address && `، ${p.own.address}`}</p><p className="text-sm text-mute">رمز المكتب بخمسة أرقام. النظام الجديد من سبعة أرقام يخص المبنى نفسه.</p></>;
  if ("near" in p) return <><p>لا مكتب باسمها في القائمة. أقرب مكتب مسجل: <Link className="text-lapis underline" href={`/place/${p.near.id}`}>{p.near.office}</Link> <b className="num">{p.near.code}</b>، نحو <span className="num">{p.near.km.toFixed(1)}</span> كم.</p><p className="text-sm text-mute">القرب لا يعني أنه المكتب الذي يخدمها. تأكد من مكتب البريد قبل استخدامه.</p></>;
  return <p className="text-mute">{p.covered ? "لم يُربط بها رمز بعد." : "رموز هذه المحافظة لم تُضف بعد."}</p>;
}
