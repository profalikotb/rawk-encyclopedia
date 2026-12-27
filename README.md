# الموسوعة التاريخية والجغرافية للبلاد المصرية

من الروك الصلاحي إلى العصر الحديث.

- `/ask`: أسئلة عربية تُجاب من السجلات وحدها (`lib/ask.ts`، بلا نموذج لغوي).
- `/maps`: أطلس 1914 فوق الخريطة الحديثة (`lib/sheets.ts`، والقياسات في `data/source/sheets1914.json`).
- `.github/workflows/weekly.yml`: يفتح كل اثنين بندًا بالمواد الجديدة للمراجعة، ولا يعدّل البيانات.

تطبيق Next.js 16 وTypeScript وTailwind، مع Supabase اختياريًا. يعمل فور نشره بنسخة قراءة ثابتة، وتُضاف لوحة الإدارة عند ربط قاعدة البيانات.

## التشغيل

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # اختبارات البحث والمحللات وقاعدة البيانات (PostgreSQL داخل الذاكرة)
npm run build
```

## النشر على Vercel

1. ارفع المشروع إلى مستودع GitHub.
2. في Vercel: Add New → Project → اختر المستودع → Deploy. لا يلزم أي متغير.

## تفعيل الإدارة (Supabase)

1. أنشئ مشروعًا في Supabase، ونفّذ ملف `supabase/migrations/001_init.sql` في SQL Editor.
2. من Authentication أنشئ مستخدمًا لك، وأوقف التسجيل العام، ثم نفّذ:
   `insert into admins(user_id) select id from auth.users where email = 'بريدك';`
3. أضف في Vercel المتغيرات المذكورة في `.env.example`، ثم أعد النشر.
4. افتح `/admin` ← النسخ الاحتياطية ← «هيّئ القاعدة بالبيانات المضمّنة». يضيف الناقص ولا يستبدل قائمًا.

المهام الدورية في `vercel.json`: بحث أسبوعي عن المستجدات (الاثنين) ونسخة احتياطية (الأحد).

## إضافة البيانات

| المصدر | الطريقة |
|---|---|
| ملف HTML أو Excel أو CSV أو JSON | `/admin` ← الاستيراد. يمر كل صف بطابور المراجعة |
| بقية التحفة السنية (ص 15–200) | GitHub ← Actions ← «جلب المصادر الخارجية» ← tuhfa |
| EGYLandscape وحدود قرى 1913م | الإجراء نفسه ← egylandscape |

يفتح الإجراء Pull Request، ودمجه هو الاعتماد. إن رُفض فتحه تلقائيًا فعّل: Settings → Actions → General → Allow GitHub Actions to create pull requests.
**بعد ربط Supabase** تصبح القاعدة هي المصدر المعروض، لذلك اضغط زر التهيئة نفسه بعد كل دمج: يضيف الجديد ولا يستبدل القائم.

## قواعد لا تُكسر

- «أخضر» حكم بشري. ترفضه القاعدة دون رقم صفحة وصورة، ولا يمنحه أي مستورد.
- الاستيراد يضيف ولا يستبدل. التصويب يمر عبر `correct_field` فيُحفظ الأصل والمرجع والتاريخ.
- الرقم الملتبس يُترك `null` ويُسجل في `uncertain`.
- العبرة لا تملأ خانة الخراج، والفدان التاريخي لا يُحوّل.

## الملفات

`data/source` السجلات المدققة يدويًا · `data/source/legacy` جداول ملف الأستاذ الأصلي ونسخته كاملة مضغوطة (`scripts/extract-legacy.py`) · `data/extra` المستورد آليًا · `lib/search.ts` البحث · `lib/tuhfa-parser.ts` محلل ويكي مصدر · `lib/egylandscape.ts` محوّل EGYLandscape · `lib/import.ts` ربط الأعمدة · `data/layers.json` طبقات الخريطة (تقبل `tiles` و`geojson`)
