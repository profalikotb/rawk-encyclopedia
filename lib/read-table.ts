import Papa from "papaparse"; import { fromEgyLandscape } from "./egylandscape"; import type { StagedRow } from "./import";
export interface Table { name: string; headers: string[]; rows: Record<string, unknown>[]; ready?: StagedRow[] }
const obj = (l: unknown): l is Record<string, unknown>[] => Array.isArray(l) && l.length > 0 && l.every((x) => x && typeof x === "object" && !Array.isArray(x));
const fromObjects = (name: string, l: Record<string, unknown>[]): Table => ({ name, headers: [...new Set(l.flatMap(Object.keys))], rows: l.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v && typeof v === "object" ? JSON.stringify(v) : v]))) });
const fromGrid = (name: string, g: unknown[][]): Table | null => { const i = g.findIndex((r) => r.filter((c) => String(c ?? "").trim()).length > 1); if (i < 0) return null; const seen = new Map<string, number>(); const headers = g[i].map((c, k) => { const h = String(c ?? "").trim() || `عمود ${k + 1}`; const n = (seen.get(h) ?? 0) + 1; seen.set(h, n); return n > 1 ? `${h} (${n})` : h; }); const rows = g.slice(i + 1).filter((r) => r.some((c) => String(c ?? "").trim())).map((r) => Object.fromEntries(headers.map((h, k) => [h, r[k]]))); return rows.length ? { name, headers, rows } : null; };
/** يستخرج مصفوفات الكائنات المكتوبة بصيغة JSON داخل وسوم script. */
export function arraysInScript(code: string): Record<string, unknown>[][] {
  const out: Record<string, unknown>[][] = [];
  for (let i = code.indexOf("["); i >= 0; i = code.indexOf("[", i + 1)) { if (!/^\[\s*\{/.test(code.slice(i, i + 40))) continue; let depth = 0, q = "", j = i; for (; j < code.length; j++) { const c = code[j]; if (q) { if (c === "\\") j++; else if (c === q) q = ""; } else if (c === '"' || c === "'" || c === "`") q = c; else if (c === "[") depth++; else if (c === "]" && --depth === 0) break; }
    const s = code.slice(i, j + 1); for (const t of [s, s.replace(/([{,]\s*)([\p{L}_$][\p{L}\p{N}_$]*)\s*:/gu, '$1"$2":').replace(/'((?:[^'\\\n]|\\.)*)'/g, (_, x) => JSON.stringify(x.replace(/\\'/g, "'"))).replace(/,\s*([}\]])/g, "$1")]) try { const v = JSON.parse(t); if (obj(v)) { out.push(v); i = j; break; } } catch {} }
  return out;
}
export async function readTable(f: File): Promise<Table[]> {
  const ext = f.name.split(".").pop()!.toLowerCase();
  if (ext === "xlsx") { const { default: read } = await import("read-excel-file/browser"); const sheets = (await (read as any)(f)) as any; const l: { sheet: string; data: unknown[][] }[] = Array.isArray(sheets?.[0]) ? [{ sheet: f.name, data: sheets }] : sheets; return l.map((s) => fromGrid(s.sheet, s.data)).filter(Boolean) as Table[]; }
  const text = (await f.text()).replace(/^\uFEFF/, "");
  if (ext === "csv") { const p = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: "greedy" }); const h = p.meta.fields ?? []; if (h.includes("PlaceID") && h.includes("PNameAR")) { const ready = p.data.map((r) => fromEgyLandscape(r, /unlocated/i.test(f.name))).filter(Boolean).map((r) => ({ place: r!.place, attestations: r!.attestations, warnings: [] })); return [{ name: "EGYLandscape", headers: h, rows: [], ready }]; } return p.data.length ? [{ name: f.name, headers: h, rows: p.data }] : []; }
  if (ext === "json") { const j = JSON.parse(text); if (obj(j)) return [fromObjects(f.name, j)]; if (obj(j?.places) && obj(j?.attestations)) { const by = Map.groupBy(j.attestations as any[], (a) => a.place_id); return [{ name: "نسخة احتياطية", headers: [], rows: [], ready: (j.places as any[]).map((p) => ({ place: p, attestations: by.get(p.id) ?? [], warnings: [] })) }]; } return Object.entries(j ?? {}).filter(([, v]) => obj(v)).map(([k, v]) => fromObjects(k, v as any)); }
  const doc = new DOMParser().parseFromString(text, "text/html"); const out = [...doc.querySelectorAll("table")].map((t, i) => fromGrid(t.caption?.textContent?.trim() || `جدول ${i + 1}`, [...t.rows].map((r) => [...r.cells].map((c) => c.textContent?.replace(/\s+/g, " ").trim())))).filter(Boolean) as Table[];
  doc.querySelectorAll("script").forEach((s) => arraysInScript(s.textContent ?? "").forEach((a) => out.push(fromObjects(`بيانات مضمّنة ${out.length + 1}`, a)))); return out;
}
