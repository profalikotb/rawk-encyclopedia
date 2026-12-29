import { describe, expect, it } from "vitest";
import { TUHFA_TEXT, parseText, expand } from "../scripts/parse-tuhfa.mjs";
describe("قيود التحفة المنقولة نصًا", () => {
  const E = TUHFA_TEXT() as any[];
  it("المحلل يستخرج الأرقام من النص نفسه", () => {
    const e = parseText(expand("م=1140 ر=43.5 عك=3000 س803=1500 كU نUW"));
    expect(e).toMatchObject({ f: 1140, r: 43.5, i1: 3000, i2: 1500, n2: "استقرت سنة 803هـ", h1: "المقطعون", h2: "المقطعون وأوقاف", x: ["إقطاع", "وقف"] });
  });
  it("كل رقم موجود في نصه، ولا اختصار باقٍ، والمعرّفات سليمة", () => {
    expect(E.length).toBeGreaterThan(600);
    for (const e of E) {
      for (const k of ["f", "r", "i1", "i2"]) if (e[k] != null && !(k === "r" && e.r <= 2) && !(k === "f" && /المساحة مجموع/.test(e.note ?? ""))) expect(e.t, `${e.p} ${e.n} ${k}`).toMatch(new RegExp(`(^|\\D)${Math.floor(e[k])}(\\D|$)`));
      expect(e.t, `${e.p} ${e.n}`).not.toMatch(/=|(^| )[كنل][UAMWQKRDS]+( |$)/);
      for (const l of [e.l ?? []].flat()) expect(l, `${e.p} ${e.n}`).toMatch(/^[\da-z_]+$/);
    }
  });
});
