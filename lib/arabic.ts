/** تطبيع للبحث فقط؛ النص المعروض لا يُمس. */
export function normalize(s: string): string {
  return toLatinDigits(s)
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[إأآٱ]/g, "ا").replace(/[ىئ]/g, "ي").replace(/ؤ/g, "و").replace(/ة/g, "ه").replace(/ء/g, "")
    .replace(/[^\p{L}\p{N}.]+/gu, " ").trim().toLowerCase();
}
export function toLatinDigits(s: string): string {
  return s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
}
/** يوحّد صور الكتابة الشائعة في أسماء النواحي: منية/ميت، شبرى/شبرا، والبادئة «ال». */
export function nameKey(s: string): string {
  return normalize(s).split(" ").map((w) => {
    const b = w.length > 4 && w.startsWith("ال") ? w.slice(2) : w;
    if (b === "ميت" || b === "منيه" || b === "مني") return "منيه";
    return b.replace(/^شبر[ياه]$/, "شبرا").replace(/ي$/, "ا").replace(/(.)ه$/, "$1ا");
  }).join(" ");
}
export function levenshtein(a: string, b: string, max = 99): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let best = i;
    for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); best = Math.min(best, cur[j]); }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}
/** 0..1 — تشابه الرسم. ليس دليلًا على تطابق الموقع. */
export function similarity(a: string, b: string): number {
  const x = nameKey(a), y = nameKey(b);
  if (!x || !y) return 0;
  return 1 - levenshtein(x, y) / Math.max(x.length, y.length);
}
export const fmt = (n: number | null | undefined) => (n == null ? "—" : n.toLocaleString("en-US", { maximumFractionDigits: 2 }));
export const fmtDate = (iso: string) => { const [y, m, d] = iso.slice(0, 10).split("-"); return `${d}/${m}/${y}`; };
export const fmtTime = (iso: string) => `${fmtDate(iso)} ${new Date(iso).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Africa/Cairo" })}`;
