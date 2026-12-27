"use client";
import dynamic from "next/dynamic"; export const MapLoader = dynamic(() => import("./atlas-map"), { ssr: false, loading: () => <p className="grid h-full place-items-center text-mute">تُحمَّل الخريطة…</p> });
