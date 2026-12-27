"""يحوّل ملف تعداد 2017 (xlsx) إلى data/source/census2017.json ويرفض أي مجموع لا يطابق.
الاستخدام: python3 scripts/import-census.py ملف.xlsx"""
import sys, re, json, collections, openpyxl
R = list(openpyxl.load_workbook(sys.argv[1], data_only=True)["Sheet1"].iter_rows(min_row=5, values_only=True))
GOV = {r[3]: r[0] for r in json.load(open("data/source/population.json"))["rows"]}  # إجمالي 2017 ← اسم المحافظة
# الشرطة الطويلة بين رقمين فاصل، وفي غيرهما مدّ
cl = lambda s: re.sub(r"\s+", " ", re.sub(r"(?<=\d)\s*ـ+\s*(?=\d)", "-", str(s)).replace("ـ", "")).strip()
S, out, names, g, m, t = collections.defaultdict(lambda: [0, 0, 0]), [], {}, None, None, None
def chk(k, v, i):
    if S[k] != list(v): raise SystemExit(f"مجموع لا يطابق في الصف {i}: {k} {S[k]} ≠ {list(v)}")
for i, (a, b, c, d, *v) in enumerate((r[:7] for r in R), 5):
    if a == "الجملة": chk("all", v, i); continue
    if a: g, m, t = cl(a), None, None
    if b == "الجملة": chk((g,), v, i); names[g] = GOV[v[2]]; continue
    if b: m, t = cl(b), None
    if c == "الجملة": chk((g, m), v, i); continue
    if c: t = cl(c)
    # «الجملة» اسم قرية في مركز العياط (211206)؛ صف المجموع هو ما يساوي ما قبله
    if d == "الجملة" and S[(g, m, t)] == list(v): continue
    if d == "الجملة" and (g, m) != ("الجيزه", "مركز العياط"): raise SystemExit(f"مجموع لا يطابق في الصف {i}")
    assert v[0] + v[1] == v[2], i
    out.append([g, m, t, cl(d), *map(int, v)])
    for k in ("all", (g,), (g, m), (g, m, t)): S[k] = [x + y for x, y in zip(S[k], v)]
assert len(names) == 27
for r in out: r[0] = names[r[0]]
json.dump(out, open("data/source/census2017.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(out), "وحدة؛", S["all"][2], "نسمة؛ كل المجاميع مطابقة")
