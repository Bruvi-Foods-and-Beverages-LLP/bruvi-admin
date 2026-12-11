import type { Metadata } from "next";
import { WarehouseStockView } from "@/components/warehouse/warehouse-stock-view";

export const metadata: Metadata = {
  title: "Stock on Hand · Warehouse · BRUVI HQ",
  description:
    "Bin-level warehouse inventory, reserved stock, and expiry tracking.",
};

export default async function WarehouseStockPage({
  searchParams,
}: {
  searchParams: Promise<{ location_id?: string | string[] }>;
}) {
  const { location_id } = await searchParams;
  return (
    <WarehouseStockView
      locationId={Array.isArray(location_id) ? location_id[0] : location_id}
    />
  );
}
