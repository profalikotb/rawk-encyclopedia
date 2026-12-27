import { toLatinDigits } from "./arabic";
import type { Variant } from "./types";
/** يستخرج قيودًا أولية من نص ويكي مصدر. كل ناتجه «قراءة أولية»: النص الآلي كثير الخطأ في الأرقام. */
export interface ParsedEntry { name: string; aka: string[]; feddan: number | null; rizaq: number | null; ibra: number | null; ibraNow: number | null; ibraNote: string | null; text: string; variants: Variant[]; warnings: string[] }
const frac = (s: string) => (/^\s*(فدان\S*\s+)?ونصف\s+وربع/.test(s) ? 0.75 : /^\s*(فدان\S*\s+)?ونصف/.test(s) ? 0.5 : /^\s*(فدان\S*\s+)?وربع/.test(s) ? 0.25 : 0);
const numAfter = (t: string, re: RegExp): number | null => {
  const m = re.exec(t); if (!m) return null;
  const v = Number(m[1]); const rest = t.slice(m.index + m[0].length);
  return Number.isFinite(v) ? v + frac(rest) : null;
};
export function cleanWiki(content: string): string {
  return toLatinDigits(content).replace(/<noinclude>[\s\S]*?<\/noinclude>/g, "").replace(/<nowiki>\*<\/nowiki>/g, "*").replace(/<br\s*\/?>/g, " ").replace(/<[^>]+>/g, "").replace(/دینار/g, "دينار");
}
const NUMV = /^(?:([شدأاك ]+?)\s*)?([\d,.]+)(?:\s*دينار)?$/;
export function parseTuhfaPage(content: string): { entries: ParsedEntry[]; lead: string; level: number } {
  const level = Number(/pagequality level=\\?"(\d)/.exec(content)?.[1] ?? 0);
  let t = cleanWiki(content);
  t = t.replace(/\{\{وسط\|[\s\S]*?\}\}\}\}/g, " ");
  const notes: string[] = [];
  t = t.replace(/\{\{حا\|([^{}]*)\}\}/g, (_, n) => { notes.push(n.trim()); return ` ⟦${notes.length - 1}⟧ `; }).replace(/\{\{[^{}]*\}\}/g, " ").replace(/\s+/g, " ").trim();
  // «* الاسم * النص» — النجمة الأولى تفتح القيد، والثانية (إن وُجدت) تغلق اسمه
  const parts = t.split("*").map((s) => s.trim());
  const lead = parts.shift() ?? "";
  const START = /(مساحت|عبرت|عبرة|قانونها|لم يعين|لم تكتب|لم تمسح|وقف |بغير|وتعرف|ويعرف|وهي |وهى |كان|للخاص|للديوان|من كفور|نقلا|خارجا)/;
  const raw: { name: string; body: string }[] = [];
  for (const part of parts) {
    if (!part) continue;
    const m = START.exec(part);
    if (!m && part.split(" ").length <= 9) raw.push({ name: part, body: "" });
    else if ((!m || m.index === 0) && raw.length) raw[raw.length - 1].body += ` ${part}`;
    else if (m && raw.length && raw[raw.length - 1].body === "" ) raw[raw.length - 1].body = part;
    else if (m) raw.push({ name: part.slice(0, m.index).trim(), body: part.slice(m.index) });
  }
  const entries = raw.filter((r) => r.name && r.body.trim()).map(({ name, body }) => {
    const variants: Variant[] = [], warnings: string[] = [];
    const strip = (s: string) => s.replace(/⟦\d+⟧/g, " ").replace(/\s+/g, " ").trim();
    for (const m of body.matchAll(/⟦(\d+)⟧/g)) {
      const v = NUMV.exec(notes[+m[1]].trim()); if (!v) continue;
      const before = body.slice(0, m.index); const last = Math.max(before.lastIndexOf("مساحت"), -1), rz = before.lastIndexOf("رزق"), ib = before.lastIndexOf("عبرت");
      variants.push({ field: ib > rz && ib > last ? "ibra" : rz > last ? "rizaq" : "feddan", ms: (v[1] ?? "؟").trim(), value: v[2] });
    }
    const text = strip(body);
    const aka = [...text.matchAll(/(?:وهي|وهى|وتعرف ب|ويعرف ب)\s*([\u0621-\u064A ]{3,28}?)(?= مساحت| عبرت| لم | قانون|$)/g)].map((m) => m[1].trim());
    const feddan = numAfter(text, /(?:مساحت\S*|قانونها)(?:\s+(?!عبرت|وب)\S+){0,4}?\s+(\d+)\s*(?=[فا]?\S*(?:فد|افد|أفد))/);
    const rizaq = numAfter(text, /رزق(?:\s+في الروك)?\s+(\d+)/);
    const ibra = numAfter(text, /عبرت\S*(?:\s+كانت)?\s+(\d+)/);
    const ibraNow = numAfter(text, /عبرت\S*[^*]{0,40}?دينار\S*\s+(?:ثم استقرت|والآن|والان|واستقرت)\s+(\d+)/);
    const ibraNote = /بحق النصف/.test(text) ? "استقرت بحق النصف" : null;
    if (/مساحت/.test(text) && feddan == null) warnings.push("ذُكرت مساحة ولم يُستخرج رقمها");
    if (/عبرت/.test(text) && ibra == null && !/لم تذكر/.test(text)) warnings.push("ذُكرت عبرة ولم يُستخرج رقمها");
    if (feddan != null && rizaq != null && rizaq > feddan) warnings.push("الرزق أكبر من المساحة: خطأ قراءة محتمل");
    if (ibra != null && ibra % 10 !== 0) warnings.push("عبرة غير مدوّرة: راجع الرقم");
    if (feddan != null && ibra != null && (ibra / feddan > 30 || ibra / feddan < 0.2)) warnings.push("نسبة العبرة إلى المساحة شاذة: رقم ناقص محتمل");
    return { name: strip(name).replace(/[()]/g, "").trim(), aka, feddan, rizaq, ibra, ibraNow, ibraNote, text, variants, warnings };
  });
  return { entries, lead: lead.replace(/⟦\d+⟧/g, " ").trim(), level };
}
