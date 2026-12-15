import type { Metadata } from "next";
import { FactoryMap } from "@/components/map/FactoryMap";
import { clientMeta } from "@/lib/sample-client";

export const metadata: Metadata = {
  title: `${clientMeta.name}ESG永續地圖`,
  description: "示範畫面：總部在台北，蘇州、越南、菲律賓、泰國廠的 ESG 指標直接標在同一張地圖上。",
};

export default function FactoryMapPage() {
  return <FactoryMap />;
}
