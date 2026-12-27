"""يستخرج جداول ملف HTML الأصلي (أطلس الروك الصلاحي، 26/12/2026) إلى data/source/legacy دون تشغيل شيفرته.
python3 -I scripts/extract-legacy.py old.html adm1.geojson"""
import re, json, sys, gzip, os
s = open(sys.argv[1], encoding='utf8').read(); js = s[s.index('"use strict"'):s.rindex('</script>')]
OUT = 'data/source/legacy/'
def lit(name):
    i = re.search(r'\b' + name + r'\s*=\s*\[', js).end() - 1; d = 0; q = ''; j = i
    while True:
        c = js[j]
        if q:
            if c == '\\': j += 1
            elif c == q: q = ''
        elif c in '"\'`': q = c
        elif c == '[': d += 1
        elif c == ']':
            d -= 1
            if d == 0: return js[i:j + 1]
        j += 1
arr = lambda n: json.loads(lit(n))
def save(n, o): json.dump(o, open(OUT + n, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
def inside(x, y, rings):
    r = False
    for ring in rings:
        k = len(ring) - 1
        for i in range(len(ring)):
            (xi, yi), (xj, yj) = ring[i][:2], ring[k][:2]
            if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi: r = not r
            k = i
    return r
AR = {'North Sinai':'شمال سيناء','South Sinai':'جنوب سيناء','Aswan':'أسوان','Red Sea':'البحر الأحمر','Matrouh':'مطروح','New Valley':'الوادي الجديد','Alexandria':'الإسكندرية','Ismailia':'الإسماعيلية','Suez':'السويس','Gharbiyya':'الغربية','Faiyum':'الفيوم','Beni Suef':'بني سويف','Minya':'المنيا','Asyut':'أسيوط','Sohag':'سوهاج','Qena':'قنا','Luxor':'الأقصر','Giza':'الجيزة','Monufia':'المنوفية','Beheira':'البحيرة','Cairo':'القاهرة','Qalyubia':'القليوبية','Dakahlia':'الدقهلية','Damietta':'دمياط','Kafr el-Sheikh':'كفر الشيخ','Port Said':'بورسعيد','Al Sharqia':'الشرقية'}
polys = []
for f in json.load(open(sys.argv[2]))['features']:
    n = AR[re.sub(r' Governo?r?ate$| Governate$', '', f['properties']['shapeName'])]; g = f['geometry']
    for p in ([g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']): polys.append((n, p, min(c[0] for c in p[0]), max(c[0] for c in p[0]), min(c[1] for c in p[0]), max(c[1] for c in p[0])))
gaz = arr('gazetteer'); seen = set(); rows = []
for r in gaz:
    if r[0] in seen: continue
    seen.add(r[0]); gov = None
    if r[20]:
        y, x = r[20]; gov = next((n for n, p, a, b, c, d in polys if a <= x <= b and c <= y <= d and inside(x, y, p)), None)
    rows.append(r + [gov])
save('gazetteer.json', rows); save('census2017.json', arr('popData')); save('units.json', arr('modernUnits')); save('book.json', arr('bookPages'))
fay = json.loads(re.sub(r'FYROOT\+"([^"]*)"', r'"https://projects.history.qmul.ac.uk/ruralsocietyislam/translations/\1"', lit('fdFay')))
save('fiscal.json', dict(draft=arr('fdDraft'), provinces=arr('fdProv'), mariut=arr('fdBorsch'), fayyum=fay, abu=arr('ag'), audit=arr('popAudit'), censusSources=arr('popSources')))
names = [[int(m[1]), m[2], n] for m in re.finditer(r'ay\((\d+),"([^"]+)","([^"]+)"\)', js) for n in m[3].split('|')]
ident = [[m[1], m[2], m[3]] for m in re.finditer(r'identify\("([^"]*)","([^"]*)","([^"]*)"\)', js)]
save('mammati.json', dict(names=names, identify=ident))
with gzip.GzipFile(OUT + 'original.html.gz', 'wb', mtime=0) as z: z.write(open(sys.argv[1], 'rb').read())
print(len(rows), 'موقعًا؛ بلا محافظة رغم وجود نقطة:', sum(1 for r in rows if r[20] and not r[-1])); print({k: os.path.getsize(OUT + k) // 1024 for k in os.listdir(OUT)}, 'أسماء ابن مماتي', len(names))
