import post from "@/data/generated/postcodes.json"; import { hasPoint } from "./labels"; import { km } from "./steps"; import type { Dataset } from "./types";
export interface Office { code: number; office: string; address: string }
const BY = post.byPlace as Record<string, Office>; export const officeOf = (id: string): Office | null => BY[id] ?? null;
export type Post = { own: Office } | { near: Office & { id: string; km: number } } | { covered: boolean };
/** رمز المكتب المسمى باسم القرية، وإلا أقرب مكتب مربوط للاسترشاد فقط. */
export function postOf(d: Dataset, id: string, gov: string | null): Post {
  const own = officeOf(id); if (own) return { own }; const covered = !!gov && post.govs.includes(gov), p = d.places.find((x) => x.id === id);
  if (!covered || !p || !hasPoint(p)) return { covered };
  let b: { id: string; km: number } | null = null; for (const x of d.places) if (BY[x.id] && hasPoint(x)) { const k = km(p, x); if (k <= 10 && (!b || k < b.km)) b = { id: x.id, km: k }; }
  return b ? { near: { ...BY[b.id], ...b } } : { covered };
}
export const byCode = (q: string): string[] => { const n = q.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660)).trim(); return /^\d{5}$/.test(n) ? Object.entries(BY).filter(([, o]) => String(o.code) === n).map(([k]) => k) : []; };
