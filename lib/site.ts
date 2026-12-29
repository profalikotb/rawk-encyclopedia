export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")).replace(/\/$/, "");
export const NAME = "الموسوعة التاريخية والجغرافية للبلاد المصرية";
export const OG = { siteName: NAME, locale: "ar_EG", type: "website" as const, images: [{ url: "/og.png", width: 1200, height: 630, alt: NAME }] };
