import sheets from "@/data/source/sheets1914.json"; import { Calibrate } from "./run";
export const metadata = { title: "معايرة اللوحات", robots: { index: false } };
export default function Page() { return <Calibrate sheets={(sheets as any[]).filter((s) => s.length === 5)} />; }
