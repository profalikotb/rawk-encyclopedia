const S = (id, title, author, kind, year, url, license, note, access) => ({ id, title, author, kind, year, url, license, note, access });
export const sources = [
 S("tuhfa","التحفة السنية بأسماء البلاد المصرية","شرف الدين يحيى ابن الجيعان (ت 885هـ)","primary","طبعة بولاق 1898م","https://ar.wikisource.org/wiki/ملف:التحفة_السنية_بأسماء_البلاد_المصرية.pdf","ملكية عامة","مصدر سجلات هذه الموسوعة حاليًا (ص 6–14). رموز الهامش: ش، د، أ، ك نسخ مخطوطة قابلها المحقق.","متاح مصورًا ونصًا"),
 S("mammati","قوانين الدواوين","الأسعد بن مماتي (ت 606هـ)","primary","تحقيق عزيز سوريال عطية","https://www.filaha.org/author_ibn_mammati.html","النص قديم، والتحقيق الحديث محمي","أوسع أثر باقٍ لبيانات الروك الصلاحي؛ يحفظ أسماء النواحي لا سجل الروك كاملًا.","يحتاج إدخالًا يدويًا"),
 S("irshad","تحفة الإرشاد","مؤلف مجهول","primary",null,null,null,"لم يُستورد بعد؛ يُعرف أساسًا عبر نقول محمد رمزي.","لم يُراجع"),
 S("nabulusi","تاريخ الفيوم وبلاده","عثمان بن إبراهيم النابلسي","primary","القرن 7هـ","https://projects.history.qmul.ac.uk/ruralsocietyislam/","قاعدة جامعة كوين ماري: لا ترخيص معلن في الصفحة","لا يُنسخ من القاعدة قبل التحقق من شروطها.","عبر مشروع أكاديمي"),
 S("duqmaq","الانتصار لواسطة عقد الأمصار","إبراهيم بن محمد ابن دقماق (ت 809هـ)","primary","طبعة بولاق، تحقيق فولرس","https://archive.org/","ملكية عامة","الجزآن 4 و5 فيهما بلاد الأقاليم.","لم يُستورد"),
 S("maqrizi","المواعظ والاعتبار (الخطط)","تقي الدين المقريزي (ت 845هـ)","primary",null,"https://ar.wikisource.org/","ملكية عامة","المرجع السردي لأخبار الروك وتواريخه.","لم يُستورد"),
 S("ramzi","القاموس الجغرافي للبلاد المصرية","محمد رمزي (ت 1945م)","reference","1953–1968م",null,"راجع حالة الحقوق قبل النقل الواسع","المرجع الأول لربط الاسم القديم بالحديث.","يحتاج إدخالًا يدويًا"),
 S("egylandscape","EGYLandscape WebGIS","N. Michel, G. Alleaume, M. Ghiglia, F. Dubertret وآخرون","academic","2019–2023م","https://egylandscape.huma-num.fr/map.html","CC BY-NC-SA 3.0 (وفق الرابط؛ النص يقول CC BY)","فهرس يجمع ابن مماتي والنابلسي وابن دقماق وابن الجيعان ورمزي وخرائط 1:50000. أداة الاستيراد جاهزة.","CSV وShapefile"),
 S("capmas","الجهاز المركزي للتعبئة العامة والإحصاء","جمهورية مصر العربية","official",null,"https://metadata.capmas.gov.eg/","راجع شروط الجهاز","لتعدادات 1996 و2006 و2017.","لم يُستورد"),
 S("cedej","CEDEJ–CAPMAS: التعدادات التاريخية","CEDEJ","academic","1882–2017م","https://www.cedejcapmas.org/","راجع شروط الموقع","14 تعدادًا.","لم يُستورد"),
 S("damietta2025","قرى دمياط وتبعيتها في الروك الصلاحي 572هـ/1176م كما ورد في قوانين الدواوين","رنا محمد ونس، علاء طه رزق، حسام المحلاوي","academic","المجلة العلمية لكلية الآداب، مج 14، ع 2، 2025، ص 172–206","https://artdau.journals.ekb.eg/article_429611_3b26f7304d9c097d9a85979fa8a97991.pdf","لا ترخيص معلن","دراسة مباشرة للروك الصلاحي؛ أسماء قراها لم تُنقل هنا لأن النص المستخرج آليًا مشوّه.","يحتاج قراءة بشرية"),
 S("sato","The Proposers and Supervisors of al-Rawk al-Nasiri","Tsugitaka Sato","academic","MSR II, 1998","https://knowledge.uchicago.edu/record/995/files/MSR_II_1998-Tsugitaka.pdf","CC BY","تاريخ الروك الناصري ورجاله.","متاح"),
 S("michel","Chefs-lieux et dépendances","Nicolas Michel","academic","MSR XXV, 2022","https://knowledge.uchicago.edu/record/5402/files/MSR-XXV-Michel.pdf","وصول مفتوح","شبكة القرى والكفور بين ابن مماتي وابن الجيعان.","متاح"),
 S("igarashi","مراجعة: سجلات الأراضي بين المماليك والعثمانيين","Daisuke Igarashi (مراجع)","academic","Al-ʿUṣūr al-Wusṭā 31","https://journals.library.columbia.edu/index.php/alusur/article/download/uw31igarashi/uw31igarashi","وصول مفتوح","يعرض الدليل على أن مساحات التحفة مأخوذة من الروك الناصري.","متاح"),
 S("geonames","GeoNames","GeoNames.org","gazetteer","2026م","https://www.geonames.org/","CC BY 4.0","إحداثيات المدن الحديثة.","مستخدم"),
 S("geoboundaries","geoBoundaries EGY ADM1","William & Mary geoLab / OpenStreetMap","gazetteer","2017م","https://www.geoboundaries.org/","ODbL 1.0","حدود المحافظات الحديثة (27 محافظة).","مستخدم"),
];
const E = (id, name, ah, ce, sort, kind, note) => ({ id, name, ah, ce, sort, kind, note });
export const eras = [
 E("salahi","الروك الصلاحي","572هـ","1176م",1,"rawk","لم يصل السجل الأصلي كاملًا. أوسع ما بقي منه في قوانين الدواوين لابن مماتي، ولم يُدخل بعد."),
 E("husami","الروك الحسامي","697هـ","1298م",2,"rawk","روك السلطان لاجين. لا توجد له هنا بيانات على مستوى القرية."),
 E("nasiri","الروك الناصري","715هـ","1315م",3,"rawk","مساحات التحفة السنية منسوبة إلى هذا الروك وفق الدراسات الحديثة، والنص يصرّح به في بعض المواضع بقوله «في الروك»."),
 E("mamluk-777","عهد الأشرف شعبان","777هـ","1376م",4,"register","ما يورده ابن الجيعان بلفظ «كانت»."),
 E("mamluk-880","عهد ابن الجيعان","نحو 880–882هـ","1475–1477م",5,"register","ما يورده ابن الجيعان بلفظ «والآن» أو «ثم استقرت»."),
 E("modern","العصر الحديث","منذ 1299هـ","منذ 1882م",6,"modern","التعدادات والتقسيمات الإدارية الحديثة. لم تُستورد أرقامها بعد."),
];
// التحفة، ص 3: إجمالي الأقاليم كما نص عليه المؤلف
export const provinceTotals = [
 { province: "ضواحي القاهرة", ibra: 153075, villages: 20, page: 3 },
 { province: "القليوبية", ibra: 419850, villages: 59, page: 3 },
 { province: "الشرقية", ibra: 1411875, villages: 380, page: 3 },
];
