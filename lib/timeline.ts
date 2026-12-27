import { fmt } from "./arabic"; import { pageRef } from "./labels"; import type { Attestation, Dataset, Place, Verification } from "./types";
export interface RamziEntry { pages: [number, number][]; old?: [string, string][]; seen?: string[]; from?: string; ev?: [string, string][]; note?: string; conflict?: string }
export interface Moment { y: number; when: string; text: string; src: string; href: string | null; v: Verification }
/** السنة الميلادية التي بدأت فيها السنة الهجرية تقريبًا؛ للترتيب والعرض التقريبي فقط */
export const hijriToCE = (h: number) => Math.floor(h * 0.970229 + 621.5774);
const NAMED: [RegExp, number][] = [[/^الروك الصلاحي/, 1176], [/^الروك الناصري/, 1315], [/^العهد العثماني/, 1517]];
export function parseWhen(s: string): { y: number; when: string } | null {
  const d = /(\d{2})\/(\d{2})\/(\d{4})م/.exec(s); if (d) return { y: +d[3] + (+d[2] - 1) / 12, when: s };
  for (const [re, y] of NAMED) if (re.test(s)) return { y, when: s };
  const h = /(\d{3,4})هـ/.exec(s); if (h) return { y: hijriToCE(+h[1]), when: `${s} (نحو ${hijriToCE(+h[1])}م)` };
  const m = /(\d{4})م/.exec(s); return m ? { y: +m[1], when: s } : null;
}
const nameIn = (a: Attestation, p: Place) => a.source_id === "ramzi" ? p.name_current ?? p.name : /^الاسم فيه: ([^.]+)/.exec(a.note ?? "")?.[1] ?? p.names.find((n) => n.source_id === a.source_id)?.name ?? p.name;
export function timeline(d: Dataset, p: Place, atts: Attestation[], rz?: RamziEntry, scan?: (n: number) => string): Moment[] {
  const S = new Map(d.sources.map((s) => [s.id, s])), out: Moment[] = [];
  const add = (a: Attestation, y: number, when: string, text: string) => out.push({ y, when, text, src: [S.get(a.source_id)?.title, pageRef(a.page)].filter(Boolean).join("، "), href: a.url ?? a.scan_url, v: a.verification });
  for (const a of atts) {
    const n = nameIn(a, p), prov = a.province ? `، من ${a.province}` : "";
    if (a.era_id === "salahi") add(a, 1176, "عصر الروك الصلاحي، 572هـ (1176م)", `وردت باسم «${n}»${prov}. شاهد اسم وتبعية، لا مساحة ولا عبرة`);
    else if (a.era_id === "nabulusi-642") add(a, 1245, "642هـ (1245م)", `وردت باسم «${n}» في سجل الفيوم`);
    else if (a.era_id === "nasiri") add(a, 1315, "الروك الناصري، 715هـ (1315م)", [a.feddan != null ? `مساحتها ${fmt(a.feddan)} فدانًا تاريخيًا` : a.uncertain.includes("feddan") ? "مساحتها ملتبسة في الطباعة" : null, a.rizaq != null ? `بها رزق ${fmt(a.rizaq)}` : null].filter(Boolean).join("، "));
    else if (a.era_id === "mamluk-777") add(a, 1376, "عهد الأشرف شعبان، 777هـ (1376م)", [a.ibra != null ? `عبرتها ${fmt(a.ibra)} دينار جيشي` : a.uncertain.includes("ibra") ? "عبرتها ملتبسة في الطباعة" : null, a.holder ? `باسم ${a.holder}` : null].filter(Boolean).join("، "));
    else if (a.era_id === "duqmaq") add(a, 1390, "ابن دقماق، القرن 8هـ (14م)", `وردت باسم «${n}»${prov}`);
    else if (a.era_id === "mamluk-880") add(a, 1475, "عهد ابن الجيعان، نحو 880هـ (1475م)", [a.ibra != null ? `استقرت عبرتها على ${fmt(a.ibra)} دينار` : null, a.holder ? `باسم ${a.holder}` : null].filter(Boolean).join("، ") || `وردت باسم «${n}»${prov}`);
    else if (a.source_id === "egylandscape") add(a, a.year_ce ?? 1913, "نحو 1913م", `مرسومة على خريطة المساحة 1:50000 باسم «${n}»`);
    else if (a.source_id === "ramzi") { if (!rz) add(a, 1945, "حتى 1945م", /ق 1/.test(a.page ?? "") ? "أدرجها محمد رمزي في قسم البلاد المندرسة" : `أدرجها محمد رمزي${prov}`); }
    else if (a.population != null) add(a, a.year_ce ?? 2017, `${a.year_ce}م`, `سكانها ${fmt(a.population)} نسمة`);
  }
  for (const [t, x] of rz?.ev ?? []) { const w = parseWhen(t); if (w) out.push({ ...w, text: x, src: `محمد رمزي، ق 2، ج 1، ص ${rz!.pages.map(([a]) => a).join("–")}`, href: scan ? scan(rz!.pages[0][1]) : null, v: "preliminary" }); }
  return out.filter((m) => m.text).sort((a, b) => a.y - b.y);
}
/** ما لا تملك الموسوعة له شاهدًا بعد؛ يُصرَّح به ولا يُملأ */
export function gaps(p: Place, atts: Attestation[], rz: RamziEntry | undefined, more: { tribes?: unknown[]; people?: unknown[]; sites?: unknown[] } | undefined): string[] {
  const h = (k: keyof Attestation) => atts.some((a) => a[k] != null); const g: string[] = [];
  if (!atts.some((a) => a.era_id !== "modern")) g.push("شاهد قبل العصر الحديث"); if (!h("feddan")) g.push("المساحة التاريخية"); if (!h("ibra")) g.push("العبرة"); g.push("الخراج المحصّل"); if (!h("holder")) g.push("الإقطاعات والأوقاف");
  if (!atts.some((a) => a.population != null)) g.push("السكان على مستوى القرية"); else g.push("تعدادات ما قبل 2017"); if (p.lat == null) g.push("الإحداثيات"); if (!rz) g.push("وقائع محمد رمزي وتواريخها"); if (!more?.tribes) g.push("القبائل والعائلات"); if (!more?.people) g.push("الأعلام"); if (!more?.sites) g.push("المساجد والكنائس والآثار"); return g;
}
