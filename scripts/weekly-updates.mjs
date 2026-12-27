// يبحث عن جديد ويفتح به بندًا للمراجعة في GitHub. لا يعدّل أي بيانات ولا يدمج شيئًا.
import { execFileSync } from "node:child_process"; import fs from "node:fs"; import { pathToFileURL } from "node:url";
const LABEL = "مراجعة-أسبوعية"; const day = (iso) => { const [y, m, d] = iso.split("-"); return `${d}/${m}/${y}`; }; const clean = (s) => String(s ?? "").replace(/[\r\n]+/g, " ").replace(/[<>[\]|`]/g, " ").replace(/@/g, "＠").trim().slice(0, 300); const safe = (u) => (/^https?:\/\/[^\s()<>]+$/.test(u ?? "") ? u : null);
export const keyOf = (f) => Buffer.from(`${f.provider}|${f.external_id}`).toString("base64url");
export function compose(found, errors, seen, today) {
  const fresh = found.filter((f) => !seen.has(keyOf(f))); if (!fresh.length) return null; const g = new Map(); for (const f of fresh) g.set(f.provider, [...(g.get(f.provider) ?? []), f]);
  const body = [`عُثر على ${fresh.length} مادة جديدة لم تُعرض من قبل. لم يُضف منها شيء إلى الموسوعة.`, "", "**للاعتماد:** ضع علامة على ما تريد إضافته، ثم اطلب إدخاله. **للرفض:** أغلق هذا البند، ولن تُعرض مواده مرة أخرى.", ""]; for (const [p, l] of g) { body.push(`### ${p}`); for (const f of l.slice(0, 60)) { const u = safe(f.url); body.push(`- [ ] ${u ? `[${clean(f.title)}](${u})` : clean(f.title)}${[f.authors, f.published && day(f.published), f.summary].filter(Boolean).map((x) => ` — ${clean(x)}`).join("")} <!--id:${keyOf(f)}-->`); } body.push(""); }
  if (errors.length) body.push(`تعذر الوصول إلى: ${errors.map(clean).join("، ")}`); return { title: `مواد جديدة للمراجعة، ${day(today)}`, body: body.join("\n").slice(0, 60000), count: fresh.length };
}
export const seenIn = (bodies) => new Set(bodies.flatMap((b) => [...String(b ?? "").matchAll(/<!--id:([\w-]+)-->/g)].map((m) => m[1])));
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { findUpdates } = await import("../lib/updates.ts"); const { found, errors } = await findUpdates(); console.log(`وُجد ${found.length}، أخطاء: ${errors.join(" | ") || "لا شيء"}`); if (!found.length && errors.length) process.exit(1);
  const gh = (...a) => execFileSync("gh", a, { encoding: "utf8", maxBuffer: 5e7 }); gh("label", "create", LABEL, "--force", "--color", "C79A3A", "--description", "مواد جديدة تنتظر موافقة المسؤول"); const seen = seenIn(JSON.parse(gh("issue", "list", "--label", LABEL, "--state", "all", "--limit", "500", "--json", "body")).map((i) => i.body));
  const r = compose(found, errors, seen, new Date().toISOString().slice(0, 10)); if (!r) { console.log("لا جديد هذا الأسبوع"); process.exit(0); } fs.writeFileSync("/tmp/issue.md", r.body); console.log(gh("issue", "create", "--title", r.title, "--label", LABEL, "--body-file", "/tmp/issue.md"));
}
