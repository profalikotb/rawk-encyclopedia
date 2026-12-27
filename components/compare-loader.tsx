"use client";
import dynamic from "next/dynamic"; export const CompareLoader = dynamic(() => import("./compare-map"), { ssr: false, loading: () => <p className="grid h-[64dvh] place-items-center text-mute">تُحمَّل الخرائط…</p> });
