import type { Metadata } from "next";
import { StockCountView } from "@/components/inventory/stock-count-view";

export const metadata: Metadata = {
  title: "Stock Count · Inventory · BRUVI HQ",
  description: "Blind cycle count variance review and manager approval.",
};

export default async function StockCountPage({ searchParams }: { searchParams: Promise<{ store?: string; count?: string; new?: string }> }) {
  const { store, count, new: newCount } = await searchParams;
  return <StockCountView key={`${store ?? ""}:${count ?? newCount ?? ""}`} initialStoreId={store}
    initialCountId={count ?? (newCount === "1" ? null : undefined)} />;
}
