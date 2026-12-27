// يتيح لسكربتات Node استيراد ملفات lib ذات المسارات بلا امتداد
import { registerHooks } from "node:module";
registerHooks({ resolve(s, c, next) { try { return next(s, c); } catch (e) { if (s.startsWith(".")) return next(`${s}.ts`, c); throw e; } } });
