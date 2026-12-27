/* ربط قرى تعداد 2017 ببطاقات الموسوعة.
   لا يُربط سجل إلا بتطابق الاسم داخل المحافظة مع انفراده في الطرفين، ومعه قرينة مكان: المركز نفسه، أو المركز الحديث الغالب على رمز المركز، أو الجوار.
   ما اختلف رسمه أو تعدد لا يُربط، بل يخرج في قائمة مراجعة. */
export const nc = (s) => s.replace(/[\u064b-\u065f\u0640]/g, "").replace(/[إأآٱ]/g, "ا").replace(/[ىئ]/g, "ي").replace(/ؤ/g, "و").replace(/ة/g, "ه").replace(/ء/g, "").replace(/[^\u0621-\u064a0-9 ]/g, " ").trim().split(/\s+/).map((w) => (w.length > 4 && w.startsWith("ال") ? w.slice(2) : w)).join(" ").replace(/\bابو /g, "ابو").replace(/(^| )(ابو|عبد|بني) /g, "$1$2").replace(/(^| )منشاه /g, "$1منشاه ").replace(/ و /g, " و");
const gov = (s) => nc(s), mk = (s) => nc(s).replace(/^(مركز|قسم|مدينه) /, "").replace(/^(اول|ثان|ثاني|ثالث|رابع) /, "").replace(/ (اول|ثان|ثاني|ثالث|رابع)$/, "").replace(/ /g, "");
/* «الاسم سابقا»: الاسم القديم مذكور في صف التعداد نفسه بين قوسين */
export const variants = (n) => { const m = /^(.*?)\s*\((.*?)\s*(سابقا|سابقاً)?\s*\)/.exec(n); return m ? [m[1], m[2]].filter((x) => x && !/سابقا/.test(x)) : [n.replace(/\s*سابقا\s*$/, "")]; };
const km = (a, b) => { const r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r), y = (b.lat - a.lat) * r; return 6371 * Math.hypot(x, y); };
const lev = (a, b) => { if (Math.abs(a.length - b.length) > 2) return 9; let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; };
const push = (m, k, v) => { if (!m.has(k)) m.set(k, []); if (!m.get(k).includes(v)) m.get(k).push(v); };
/** census: [المحافظة، المركز، النوع، الاسم، ذكور، إناث، الجملة]؛ places: السجلات القائمة ذات الاسم الحالي */
export function linkCensus(census, places) {
  const live = places.filter((p) => p._gov && p.name_current && p.status !== "extinct"), J = (g, n) => `${gov(g)}|${n.replace(/ /g, "")}`;
  const P = new Map(), C = new Map(), city = (n) => /^مدينه /.test(n);
  for (const p of live) push(P, J(p._gov, nc(p.name_current)), p);
  census.forEach((r, i) => { if (/^الملحقات/.test(r[3])) return; for (const v of variants(r[3])) { const n = nc(v); if (n) push(C, J(r[0], city(n) ? n.slice(6) : n), i); } });
  const links = new Map(), used = new Map(), review = []; const set = (p, i, why) => { links.set(p.id, { i, why }); used.set(i, p); };
  const same = (p, i) => p._markaz && mk(p._markaz) === mk(census[i][1]);
  /* أ) الاسم والمحافظة والمركز، مع الانفراد داخل المركز في الطرفين */
  for (const [k, ps] of P) { const cs = C.get(k) ?? []; for (const i of cs) { const a = ps.filter((p) => same(p, i)); if (a.length !== 1 || used.has(i)) continue; const b = cs.filter((j) => mk(census[j][1]) === mk(census[i][1])); if (b.length === 1) set(a[0], i, "المركز نفسه"); } }
  /* المركز الحديث الغالب على كل رمز مركز، من الروابط المؤكدة والأسماء المنفردة في المحافظة */
  const vote = new Map(), code = (p) => p.id.slice(4, 8); const one = [];
  for (const [k, ps] of P) { const cs = C.get(k) ?? []; if (ps.length === 1 && cs.length === 1 && !links.has(ps[0].id) && !used.has(cs[0])) one.push([ps[0], cs[0]]); }
  const tally = (p, i) => { const c = code(p); if (!vote.has(c)) vote.set(c, new Map()); const m = vote.get(c), x = mk(census[i][1]); m.set(x, (m.get(x) ?? 0) + 1); };
  for (const [id, l] of links) tally({ id }, l.i); for (const [p, i] of one) tally(p, i);
  const major = (p, i) => { const m = vote.get(code(p)); if (!m) return false; const t = [...m.values()].reduce((a, b) => a + b, 0), n = m.get(mk(census[i][1])) ?? 0; return n >= 5 && n / t >= 0.2; };
  const near = (p, i) => { if (p.lat == null) return false; const pool = [...links].map(([id, l]) => [byId.get(id), l.i]).concat(one.filter(([q]) => q !== p)).filter(([q]) => q !== p && q.lat != null).map(([q, j]) => [km(p, q), j]).sort((a, b) => a[0] - b[0]).slice(0, 8).filter((x) => x[0] < 12); return pool.filter(([, j]) => mk(census[j][1]) === mk(census[i][1])).length >= 2; };
  const byId = new Map(live.map((p) => [p.id, p])); const ok = [];
  /* ب) منفرد في المحافظة كلها، مع قرينة مكان */
  for (const [p, i] of one) { const n = near(p, i); if (n || (p.lat == null && major(p, i))) ok.push([p, i, n ? "منفرد في المحافظة، والجوار يؤيده" : "منفرد في المحافظة، ومركزه الحديث يؤيده"]); else review.push([p, [i], "الاسم مطابق والمركز مختلف"]); }
  for (const [p, i, w] of ok) if (!used.has(i)) set(p, i, w);
  /* ج) الاسم متكرر في المحافظة: لا يُحسم آليًا */
  for (const [k, ps] of P) { const all = C.get(k) ?? [], cs = all.filter((i) => !used.has(i)), a = ps.filter((p) => !links.has(p.id)); if (!cs.length || !a.length || (ps.length === 1 && all.length === 1)) continue; for (const p of a) review.push([p, cs, "الاسم متكرر في المحافظة"]); }
  /* د) اختلاف في الرسم: اقتراح للمراجعة فقط */
  const inRev = new Set(review.map((r) => r[0].id)), free = census.map((_, i) => i).filter((i) => !used.has(i)); const fg = new Map(); for (const i of free) for (const v of variants(census[i][3])) push(fg, gov(census[i][0]), [nc(v).replace(/ /g, ""), i]);
  for (const p of live) { if (links.has(p.id) || inRev.has(p.id)) continue; const n = nc(p.name_current).replace(/ /g, ""), c = (fg.get(gov(p._gov)) ?? []).map(([m, i]) => [lev(n, m), i]).filter(([d, i]) => d <= (n.length > 7 ? 2 : 1) && (same(p, i) || near(p, i))).sort((a, b) => a[0] - b[0]); if (c.length) review.push([p, [...new Set(c.slice(0, 3).map((x) => x[1]))], "اختلاف في رسم الاسم"]); }
  return { links, review, live: live.length };
}
