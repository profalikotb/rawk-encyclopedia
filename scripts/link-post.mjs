/* ربط مكاتب البريد ببطاقات القرى: الاسم نفسه داخل المحافظة، منفردًا في الطرفين، والمركز المذكور في عنوان المكتب لا يخالف مركز البطاقة.
   القرية التي لا مكتب باسمها لا يُنسب إليها رمز. */
import { nc } from "./link-census.mjs";
const sq = (s) => nc(s).replace(/ /g, "");
/** files: [{gov, rows:[[رمز، مكتب، عنوان]]}]؛ mkOf: معرّف الموضع ← مركزه في التعداد */
export function linkPost(files, places, census, mkOf) {
  const links = new Map(), loose = [];
  for (const { gov, rows } of files) {
    const mks = [...new Set(census.filter((r) => r[0] === gov).map((r) => r[1].replace(/^(مركز|قسم( (أول|اول|ثان|ثانى|ثالث))?) /, "")))].map((m) => [sq(m), nc(m)]).sort((a, b) => b[0].length - a[0].length);
    const live = places.filter((p) => p._gov === gov && p.name_current && p.status !== "extinct"), by = new Map(); for (const p of live) { const k = sq(p.name_current); by.set(k, [...(by.get(k) ?? []), p]); }
    const take = new Map();
    for (const row of rows) { const [code, office, addr, as] = row; if (/فرع[ىي]/.test(office)) continue;
      const strip = (s) => { let n = nc(s); for (const [, m] of mks) if (n.endsWith(` ${m}`)) return n.slice(0, -m.length - 1); return n; };
      const v = /قرية\s*([^/–-]+)/.exec(addr)?.[1], names = new Set(as ? [sq(as)] : [office.split("/")[0], strip(office), ...(v ? [strip(v)] : [])].map(sq));
      const a = sq(`${addr} ${office}`), own = [...names][0], hint = mks.filter(([k]) => k !== own && a.includes(k)).map(([k]) => k);
      const c = [...new Set([...names].flatMap((n) => by.get(n) ?? []))].filter((p) => { const m = mkOf.get(p.id) ?? p._markaz; return !hint.length || !m || hint.some((h) => sq(m).includes(h)); });
      if (c.length === 1) take.set(c[0].id, [...(take.get(c[0].id) ?? []), row]); else loose.push([gov, ...row, c.length]);
    }
    for (const [id, r] of take) if (r.length === 1) links.set(id, { code: r[0][0], office: r[0][1], address: r[0][2] }); else loose.push(...r.map((x) => [gov, ...x, r.length]));
  }
  return { links, loose };
}
