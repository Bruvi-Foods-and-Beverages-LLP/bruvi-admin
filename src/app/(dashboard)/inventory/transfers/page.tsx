import type { Metadata } from "next";
import { TransferStockView } from "@/components/inventory/transfer-stock-view";

export const metadata: Metadata = {
  title: "Transfers · Inventory · BRUVI HQ",
  description: "Stock transfers, dispatch, and store receipt tracking.",
};

export default async function TransferStockPage({
  searchParams,
}: {
  searchParams: Promise<{
    id?: string;
    new?: string;
    from?: string;
    to?: string;
    item?: string;
  }>;
}) {
  const params = await searchParams;
  return (
    <TransferStockView
      initialTransferId={params.id}
      startNew={params.new === "1"}
      initialSourceId={params.from}
      initialDestinationId={params.to}
      initialItemId={params.item}
    />
  );
}
