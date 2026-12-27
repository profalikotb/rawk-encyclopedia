"use client";
import { useEffect, useState } from "react";
type S = [number, string, string, number, number]; type Peak = [number, number];
/** يقيس الإطار الخارجي لكل لوحة: خطوط داكنة ممتدة، ثم يختار الزوجين اللذين تطابق نسبتهما أبعاد خلية الشبكة. */
function measure(img: HTMLImageElement, s: S) {
  const W = img.naturalWidth, H = img.naturalHeight, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(img, 0, 0); const px = g.getImageData(0, 0, W, H).data;
  const dark = (x: number, y: number) => { const i = (y * W + x) * 4; return px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11 < 125 ? 1 : 0; };
  // الميل: نسمح بانحراف ±3 بكسل بتقسيم الخط إلى 12 قطعة وأخذ أفضل موضع في كل قطعة
  const line = (pos: number, vert: boolean) => { const L = vert ? H : W, a = Math.round(L * 0.12), b = Math.round(L * 0.88), seg = (b - a) / 12; let t = 0; for (let k = 0; k < 12; k++) { let best = 0; for (let o = -2; o <= 2; o++) { let n = 0, m = 0; for (let q = a + k * seg; q < a + (k + 1) * seg; q += 2) { const p = pos + o; if (p < 0 || p >= (vert ? W : H)) continue; m++; n += vert ? dark(p, Math.round(q)) : dark(Math.round(q), p); } best = Math.max(best, m ? n / m : 0); } t += best; } return t / 12; };
  const plain = (pos: number, vert: boolean) => { const L = vert ? H : W; let n = 0, m = 0; for (let q = Math.round(L * 0.15); q < L * 0.85; q += 5) { if (pos < 0 || pos >= (vert ? W : H)) return 1; m++; n += vert ? dark(Math.round(pos), q) : dark(q, Math.round(pos)); } return n / m; };
  const alone = (pos: number, vert: boolean) => plain(pos - 10, vert) < 0.4 && plain(pos + 10, vert) < 0.4;
  const peaks = (from: number, to: number, vert: boolean): Peak[] => { const v: Peak[] = []; for (let p = from; p < to; p++) v.push([p, line(p, vert)]); const out: Peak[] = []; for (const x of [...v].sort((m, n) => n[1] - m[1])) { if (x[1] < 0.55 || out.length >= 6) break; if (out.some((o) => Math.abs(o[0] - x[0]) < 6) || !alone(x[0], vert)) continue; const pl = v.filter((y) => Math.abs(y[0] - x[0]) < 6 && y[1] >= x[1] - 0.02); out.push([pl.reduce((z, y) => z + y[0], 0) / pl.length, x[1]]); } return out; };
  const l = peaks(4, Math.round(W * 0.17), true), r = peaks(Math.round(W * 0.83), W - 4, true), t = peaks(4, Math.round(H * 0.19), false), b = peaks(Math.round(H * 0.81), H - 4, false);
  const lat = ((s[4] + 0.1) * Math.PI) / 180, w = 0.25 * 111.32 * Math.cos(lat) * (1 + 0.00336 * Math.sin(lat) ** 2) / 0.5, h = 0.2 * (111.133 - 0.559 * Math.cos(2 * lat)) / 0.5, want = (w + 2.2) / (h + 2.2);
  let best: any = null; for (const L of l) for (const R of r) for (const T of t) for (const B of b) { const e = (R[0] - L[0]) / (B[0] - T[0]) / want - 1; const ppcm = (R[0] - L[0]) / (w + 2.2) / (W / 1536); if (ppcm < 25.6 || ppcm > 27.3) continue; const sc = L[1] + R[1] + T[1] + B[1] - Math.abs(e) * 120; if (!best || sc > best.sc) best = { sc, e, L: L[0], R: R[0], T: T[0], B: B[0], k: L[1] + R[1] + T[1] + B[1] }; }
  if (!best) return `${s[0]} ${W}x${H} لا إطار ${l.length},${r.length},${t.length},${b.length}`; const kx = (best.R - best.L) / (w + 2.2), ky = (best.B - best.T) / (h + 2.2), i = 1.1;
  const f = (x: number) => x.toFixed(4); return `${s[0]} ${W}x${H} ${f((best.L + i * kx) / W)} ${f((best.R - i * kx) / W)} ${f((best.T + i * ky) / H)} ${f((best.B - i * ky) / H)} e=${(best.e * 100).toFixed(2)} k=${best.k.toFixed(2)} ppcm=${kx.toFixed(2)}`;
}
export function Calibrate({ sheets }: { sheets: S[] }) {
  const [out, setOut] = useState<string[]>([]), [n, setN] = useState(0);
  useEffect(() => { let stop = false; const q = new URLSearchParams(location.search), a = Number(q.get("from") ?? 0), z = Number(q.get("to") ?? 999), list = sheets.filter((s) => s[0] >= a && s[0] <= z); (async () => { const job = async () => { while (list.length && !stop) { const s = list.shift()!; const line = await new Promise<string>((ok) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => { try { ok(measure(im, s)); } catch (e) { ok(`${s[0]} خطأ ${e}`); } }; im.onerror = () => ok(`${s[0]} تعذر التحميل`); im.src = `https://archive.org/download/${s[1]}/${s[2]}.jpg`; }); setOut((o) => [...o, line]); setN((x) => x + 1); } }; await Promise.all([job(), job(), job()]); if (!stop) setOut((o) => [...o, "انتهى"]); })(); return () => { stop = true; }; }, [sheets]);
  return <div dir="ltr"><p>{n}</p><pre className="text-xs">{out.join("\n")}</pre></div>;
}
