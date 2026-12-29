import type { Metadata, Viewport } from "next";
import "@fontsource/ibm-plex-sans-arabic/400.css"; import "@fontsource/ibm-plex-sans-arabic/500.css"; import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/amiri/400.css"; import "@fontsource-variable/reem-kufi/index.css"; import "leaflet/dist/leaflet.css"; import "./globals.css";
import { OG, SITE } from "@/lib/site"; import { Nav } from "@/components/nav";
export const metadata: Metadata = { metadataBase: new URL(SITE), openGraph: OG, twitter: { card: "summary_large_image", images: ["/og.png"] }, title: { default: "الموسوعة التاريخية والجغرافية للبلاد المصرية", template: "%s — موسوعة البلاد المصرية" }, description: "من الروك الصلاحي إلى العصر الحديث: أسماء القرى المصرية وتبعيتها ومساحاتها وعبرتها وخرائطها، مع مرجع كل معلومة", manifest: "/manifest.webmanifest", appleWebApp: { capable: true, title: "البلاد المصرية", statusBarStyle: "default" }, icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#132c55" };
const theme = `try{var t=localStorage.getItem("theme");document.documentElement.dataset.theme=t||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")}catch(e){document.documentElement.dataset.theme="light"}if("serviceWorker" in navigator&&location.hostname!=="localhost")addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){})})`;
export default function Root({ children }: { children: React.ReactNode }) {
  return (<html lang="ar" dir="rtl" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: theme }} /></head><body>
    <a href="#main" className="sr-only focus:not-sr-only">تخطَّ إلى المحتوى</a><Nav /><main id="main" className="wrap py-6">{children}</main>
    <footer className="wrap no-print border-t border-line py-6 text-sm text-mute">النصوص القديمة ملكية عامة. الحدود: geoBoundaries/OpenStreetMap (ODbL). الإحداثيات: GeoNames (CC BY 4.0). <a className="underline" href="/admin">الإدارة</a></footer></body></html>);
}
