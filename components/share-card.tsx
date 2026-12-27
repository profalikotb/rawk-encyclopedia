"use client";
import { useEffect, useRef, useState } from "react"; import { fmt } from "@/lib/arabic"; import type { Village } from "@/lib/village";
const W = 1080, H = 1350;
/** يُرسم في المتصفح: لا خادم صور، والخط العربي من خطوط الموقع نفسها. */
async function draw(c: HTMLCanvasElement, v: Village, host: string) {
  const root = getComputedStyle(document.documentElement), kufi = root.getPropertyValue("--font-kufi") || '"Reem Kufi Variable"', K = `"Reem Kufi Variable", ${kufi}`, P = `"IBM Plex Sans Arabic", sans-serif`;
  await Promise.all([document.fonts.load(`700 90px "Reem Kufi Variable"`, "قرية"), document.fonts.load(`400 40px "IBM Plex Sans Arabic"`, "قرية"), document.fonts.load(`600 40px "IBM Plex Sans Arabic"`, "قرية")]).catch(() => {});
  c.width = W; c.height = H; const x = c.getContext("2d")!; x.direction = "rtl"; x.textAlign = "right"; const R = W - 90;
  x.fillStyle = "#132c55"; x.fillRect(0, 0, W, H); x.strokeStyle = "#c79a3a"; x.lineWidth = 6; x.strokeRect(36, 36, W - 72, H - 72); x.lineWidth = 2; x.strokeRect(50, 50, W - 100, H - 100);
  const fit = (t: string, w: number, size: number, font: (s: number) => string) => { let s = size; do { x.font = font(s); s -= 2; } while (x.measureText(t).width > w && s > 22); };
  x.fillStyle = "#e8c878"; x.font = `500 38px ${P}`; x.fillText("قريتي في الموسوعة التاريخية للبلاد المصرية", R, 140);
  x.fillStyle = "#fff"; fit(v.name, W - 180, 128, (s) => `700 ${s}px ${K}`); x.fillText(v.name, R, 290);
  x.fillStyle = "#d5deeb"; fit(v.where, W - 180, 42, (s) => `400 ${s}px ${P}`); x.fillText(v.where, R, 362);
  const rows: [string, string, string][] = []; if (v.first) rows.push(["أقدم ذكر لدينا", [v.first.t, v.first.ce].filter(Boolean).join(" / "), v.first.src]); if (v.old.length) rows.push(["أسماء أخرى", v.old.slice(0, 3).map((o) => o.name).join("، "), ""]);
  if (v.pop) rows.push(["السكان في تعداد 2017", `${fmt(v.pop.total)} نسمة`, `الترتيب ${v.pop.rank} من ${v.pop.of} في ${v.pop.markaz}`]); if (v.feddan) rows.push(["المساحة في التحفة السنية", `${fmt(v.feddan)} فدانًا تاريخيًا`, ""]);
  let y = 470; for (const [l, b, s] of rows) { x.fillStyle = "#c79a3a"; x.fillRect(R + 14, y - 34, 6, s ? 150 : 106); x.fillStyle = "#e8c878"; x.font = `500 34px ${P}`; x.fillText(l, R - 10, y); x.fillStyle = "#fff"; fit(b, W - 200, 60, (z) => `600 ${z}px ${P}`); x.fillText(b, R - 10, y + 66); if (s) { x.fillStyle = "#d5deeb"; fit(s, W - 200, 32, (z) => `400 ${z}px ${P}`); x.fillText(s, R - 10, y + 114); } y += s ? 200 : 156; }
  x.textAlign = "center"; x.direction = "ltr"; x.fillStyle = "#d5deeb"; x.font = `400 30px ${P}`; x.fillText(host, W / 2, H - 84);
}
export function ShareCard({ v }: { v: Village }) {
  const ref = useRef<HTMLCanvasElement>(null), blob = useRef<Blob | null>(null), [ready, setReady] = useState(false), [msg, setMsg] = useState("");
  useEffect(() => { let on = true; const c = ref.current!; setReady(false); draw(c, v, location.host).then(() => c.toBlob((b) => { if (on && b) { blob.current = b; setReady(true); } }, "image/png")); return () => { on = false; }; }, [v]);
  const text = () => `${v.name}${v.pop ? `: ${fmt(v.pop.total)} نسمة في تعداد 2017` : ""}${v.first ? `، وأقدم ذكر لها في الموسوعة ${v.first.t}` : ""}\n${location.origin}/my-village?id=${encodeURIComponent(v.id)}`;
  const save = () => { const u = URL.createObjectURL(blob.current!), a = document.createElement("a"); a.href = u; a.download = `${v.name}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
  const share = async () => { const f = new File([blob.current!], "my-village.png", { type: "image/png" }); if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text: text() }); } catch (e) { if ((e as Error).name !== "AbortError") { save(); setMsg("تعذرت المشاركة المباشرة، فحُفظت الصورة."); } } } else { save(); setMsg("حُفظت الصورة. أرفقها في واتساب."); } };
  return (<div className="grid gap-3"><canvas ref={ref} width={W} height={H} role="img" aria-label={`بطاقة ${v.name} للمشاركة`} className="w-full max-w-sm justify-self-center rounded" /><div className="flex flex-wrap justify-center gap-2"><button className="btn btn-p" disabled={!ready} onClick={share}>شارك الصورة</button><button className="btn" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(text())}`, "_blank", "noopener")}>أرسل الرابط بواتساب</button><button className="btn" disabled={!ready} onClick={save}>احفظ الصورة</button></div>{msg && <p className="text-center text-sm text-mute" role="status">{msg}</p>}</div>);
}
