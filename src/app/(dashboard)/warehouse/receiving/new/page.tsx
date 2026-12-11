import type { Metadata } from "next";
import { CreateReceiptView } from "@/components/warehouse/create-receipt-view";

export const metadata: Metadata = {
  title: "New Goods Receipt · Warehouse · BRUVI HQ",
};

export default async function NewReceiptPage({
  searchParams,
}: {
  searchParams: Promise<{ location_id?: string; purchase_order_id?: string }>;
}) {
  const { location_id, purchase_order_id } = await searchParams;
  return (
    <CreateReceiptView
      locationId={typeof location_id === "string" ? location_id : undefined}
      purchaseOrderId={
        typeof purchase_order_id === "string" ? purchase_order_id : undefined
      }
    />
  );
}
