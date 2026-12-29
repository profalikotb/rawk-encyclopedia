// يقرأ data/source/tuhfa/*.txt ويستخرج الأرقام وأصحاب الجهات من النص المنقول نفسه، فلا يُكتب الرقم مرتين.
// سطر الصفحة: «# الصفحة رمز_العمل». سطر القيد: معرّفات | الاسم=أسماء أخرى | النص | إضافات
// المعرّفات: «-» بلا ربط، و«أ+ب» قيد مشترك. الإضافات مفصولة بـ«؛؛»: «ش:feddan=1074» فرق نسخة، «?name» غير مؤكد، «pg=26-27»، «f=null» إلغاء قيمة، وما عداها ملاحظة.
// اختصارات النص (تُوسَّع إلى صيغة الكتاب): م=المساحة، ق=القانون، ر=الرزق، ع=العبرة، عك=العبرة كانت، مع=المساحة بما فيها من الرزق، من=نقا وخرس، مب=نقا وخرس ومستبحر، مر=في الروك، س=استقرت (س803=1500)، و=والآن كذا دينار؛
// ك.. لصاحب الجهة قديمًا، ن.. «والآن»، ل.. بلا قديم. الحروف: U المقطعون، A العربان، M أملاك، W أوقاف، Q وقف، K ملك، R رزق، D الديوان المفرد، S المماليك السلطانية. «^» مذكر، و«&» مثنى.
import fs from "node:fs";
const WHO = { U: "المقطعين", A: "العربان", M: "أملاك", W: "أوقاف", Q: "وقف", K: "ملك", R: "رزق", D: "الديوان المفرد", S: "المماليك السلطانية" };
export function expand(src) {
  const g = src[0] === "^" ? "m" : src[0] === "&" ? "d" : "f", s = g === "f" ? src : src.slice(1).trim(), H = { f: "ها", m: "ه", d: "هما" }[g], B = { f: "بها", m: "به", d: "بهما" }[g], K = { f: "كانت", m: "كان", d: "كانتا" }[g];
  const fed = (n) => (n.endsWith(".5") ? `${n.slice(0, -2)} فدان ونصف` : /^\d*?(?:[3-9]|10)$/.test(n) && Number(n.slice(-2)) <= 10 && Number(n.slice(-2)) >= 3 ? `${n} أفدنة` : `${n} فدان`); let prev = "";
  const who = (c, old) => [...c].map((x, i) => { const w = WHO[x], same = old && x === old[0]; if (same) return i ? "ولهم" : "لهم"; const plain = "MWQKR".includes(x); return (i ? "و" : "") + (plain ? w : `لل${w.slice(2)}`); }).join(" ");
  const out = s.split(/\s+/).map((k) => { let m;
    if ((m = k.match(/^(م|مع|من|مب|مر|ق|ر|ع|عك|و|س(\d*))=([\d.]+)$/))) { const [, a, y, n] = m; return ({ من: `مساحت${H} نقا وخرس ${fed(n)}`, مب: `مساحت${H} نقا وخرس ومستبحر ${fed(n)}`, مر: `مساحت${H} في الروك ${fed(n)}`, مع: `مساحت${H} بما ${{ f: "فيها", m: "فيه", d: "فيهما" }[g]} من الرزق ${fed(n)}`, م: `مساحت${H} ${fed(n)}`, ق: `قانون${H} ${fed(n)}`, ر: `${B} رزق ${fed(n)}`, ع: `عبرت${H} ${n} دينار`, عك: `عبرت${H} كانت ${n} دينار`, و: `والآن ${n} دينار` }[a] ?? `ثم استقرت${y ? ` في سنة ${y}` : ""} ${n} دينار`) + "،"; }
    if ((m = k.match(/^([كنل])([UAMWQKRDS]+)$/))) { if (m[1] === "ك") { prev = m[2]; return `${K} ${who(m[2])}`; } return (m[1] === "ن" ? "والآن " : "") + who(m[2], m[1] === "ن" ? prev : ""); }
    return k === "ك" ? K : k === "ن" ? "والآن" : k; }).join(" ");
  return out.replace(/دينار، (ثم|والآن \d)/g, "دينار $1").replace(/،\s*،/g, "،").replace(/،$/, "").trim();
}
const N = "(\\d+)(?: *(?:فدان(?:ًا|ا)?|أفدنة|فدادين|دينار(?:ًا|ا)?|دنانير))?( *(?:فدان(?:ًا|ا)? *)?ونصف)?";
const num = (m) => (m ? Number(m[1]) + (m[2] ? 0.5 : 0) : undefined);
const clean = (s) => s?.replace(/[،.\s]+$/, "").trim();
export function parseText(t) {
  const o = {}, area = num(t.match(new RegExp(`(?:مساحت(?:ها|ه|هما|هم|هن)|قانون(?:ها|ه|هما)) (?:كانت |في الروك |نقا وخرس(?: ومستبحر| وشراقي)? |بما في(?:ها|ه|هما) من الرزق |بالرزق |في الروك بالرزق )?${N}`))), riz = num(t.match(new RegExp(`(?<!ال)رزق (?:في الروك )?${N}`)));
  if (area != null) o.f = area; if (riz != null) o.r = riz;
  const ib = t.match(new RegExp(`عبرت(?:ها|ه|هما|هم|هن)(?: كانت)? ${N}`)) ; const ib2 = t.match(new RegExp(`عبرة الناحية ${N}`)); if (ib2) o.i1 = num(ib2); else if (ib) o.i1 = num(ib);
  const st = t.match(new RegExp(`(?:ثم استقرت|واستقرت|والآن استقرت|والآن)((?: في)?(?: \\d+)?(?: شهر)?(?: [\\u0600-\\u06ff]+){0,3}? سنة (\\d{3}))? ${N}(?= دينار|،| |$)`));
  if (st) { const [, , y, n, h] = st; o.i2 = Number(n) + (h ? 0.5 : 0); if (y) o.n2 = `استقرت سنة ${y}هـ`; }
  const hf = t.match(/(?:استقرت|والآن)(?: في سنة (\d{3}))? بحق (النصف|الربع|الثلث|الثلثين)/); if (hf) o.n2 = `استقرت${hf[1] ? ` سنة ${hf[1]}هـ` : ""} «بحق ${hf[2]}»`;
  const rest = t.replace(/\(.*?\)/g, "").replace(/\s+/g, " "), h1 = rest.match(/(?:كانتا|كانا|كانت?)(?: باسم(?!ه)| بيد)? ?((?:لل|ل(?=[اأ])|وقف|ال|[اأ]|متولي|ديوان|جاري?|محمد|خاص|رزق|[\u0600-\u06ff])[^،\d]*?)(?:،? والآن|$|،)/), h2 = rest.match(/والآن(?! استقر| *دينار| بحق)(?: باسم(?!ه)| بيد)? ?([^\d]*?)$/) ;
  const lam = (s) => clean(s)?.replace(/^ا? ?(باسم|بيد) /, "").replace(/^لل(?=[\u0600-\u06ff])/, "ال").replace(/^لديوان/, "ديوان").replace(/(^| )وللع/g, "$1والع").replace(/(^| )ولل(?=[\u0600-\u06ff])/g, "$1وال");
  const nom = (s) => s?.replace(/المقطعين/g, "المقطعون").replace(/أملاكا/g, "أملاك");
  let a = h1 && !/^(\d|\s*$)/.test(h1[1]) ? nom(lam(h1[1])) : undefined, b = h2 ? nom(lam(h2[1])) : undefined;
  if (a && b) b = b.replace(/^(لهم|باسمهم|لهما|باسمه|له)(?= |$)/, a.startsWith("العربان و") ? "العربان" : a.startsWith("المقطعون و") ? "المقطعون" : a).replace(/^(.*)بكمالها$/, "$1").trim();
  if (!a && !b) { const g = rest.match(/(?:^|، |(?:دينار(?:ًا|ا)?|فدان(?:ًا|ا)?|ونصف|أفدنة|بحق النصف|تذكر|تعين|تمسح|مساحة|وربع)،? )((?:باسم|لل|لديوان|ل(?=[أ])|وقف|أوقاف|أملاك|رزق)[^\d]*)$/); if (g) b = nom(lam(g[1])); }
  if (a) o.h1 = a.replace(/ بكمالها$/, ""); if (b) o.h2 = b.replace(/ بكمالها$/, "");
  const x = [], q = b ?? ""; if (/مقطع|أمير|أمراء|مماليك|أجناد|مقدم/i.test(q)) x.push("إقطاع"); if (/عربان|عرب /.test(q)) x.push("عربان"); if (/ملك|أملاك/.test(q)) x.push("ملك"); if (/وقف|أوقاف/.test(q)) x.push("وقف"); if (/رزق/.test(q)) x.push("رزق"); if (/ديوان|خاص الشريف|الخاص|ذخيرة/.test(q)) x.push("ديوان"); if (x.length) o.x = x;
  return o;
}
export function parseFile(src) {
  const out = []; let p, w;
  for (const [i, raw] of src.split("\n").entries()) {
    const line = raw.trim(); if (!line || line.startsWith("//")) continue;
    const h = line.match(/^# (\d+) (\S+)$/); if (h) { p = Number(h[1]); w = h[2]; continue; }
    const c = line.split("|").map((s) => s.trim()); if (c.length < 3 || !p) throw new Error(`سطر ${i + 1}: ${line}`);
    const [n, ...al] = c[1].split("="), t = expand(c[2]), e = { w, p, n, ...parseText(t), t }; if (al.length) e.a = al;
    if (c[0].endsWith("+")) e.l = c[0].split("+").filter(Boolean); else if (c[0].includes("+")) e.l = c[0].split("+"); else if (c[0] !== "-") e.l = c[0];
    const notes = [];
    for (const k of (c[3] ?? "").split("؛؛").map((s) => s.trim()).filter(Boolean)) {
      let m; if ((m = k.match(/^\?(\w+)$/))) (e.u ??= []).push(m[1]); else if ((m = k.match(/^pg=(.+)$/))) e.pg = m[1];
      else if ((m = k.match(/^([^:=]+):(name|feddan|rizaq|ibra|holder)=(.+)$/))) (e.v ??= []).push([m[2], m[1], m[3]]);
      else if ((m = k.match(/^(f|r|i1|i2|h1|h2|n2)=(.*)$/))) { if (m[2] === "null") delete e[m[1]]; else e[m[1]] = /^[\d.]+$/.test(m[2]) ? Number(m[2]) : m[2]; }
      else if (k === "x=null") delete e.x; else if ((m = k.match(/^x=(.+)$/))) e.x = m[1].split("،"); else notes.push(k);
    }
    if (notes.length) e.note = notes.join(" "); out.push(e);
  }
  return out;
}
const dir = new URL("../data/source/tuhfa/", import.meta.url);
export const TUHFA_TEXT = () => fs.readdirSync(dir).filter((f) => f.endsWith(".txt")).sort().flatMap((f) => { try { return parseFile(fs.readFileSync(new URL(f, dir), "utf8")); } catch (x) { throw new Error(`${f}: ${x.message}`); } });
