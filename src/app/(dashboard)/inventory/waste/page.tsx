import type { Metadata } from "next";
import { WasteEntryView } from "@/components/inventory/waste-entry-view";

export const metadata: Metadata = {
  title: "Waste Log · Inventory · BRUVI HQ",
  description: "Network-wide waste log and costed waste entry.",
};

export default async function WasteEntryPage({ searchParams }: { searchParams: Promise<{ store?: string }> }) {
  const {store} = await searchParams;
  return <WasteEntryView initialStoreId={store} />;
}
