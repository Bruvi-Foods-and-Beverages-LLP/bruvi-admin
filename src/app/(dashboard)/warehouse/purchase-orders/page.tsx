import type { Metadata } from "next";
import { PurchaseOrdersView } from "@/components/warehouse/purchase-orders-view";

export const metadata: Metadata = {
  title: "Purchase Orders · Warehouse · BRUVI HQ",
};

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export default async function WarehousePage({
  searchParams,
}: {
  searchParams: Promise<{ location_id?: string | string[] }>;
}) {
  const query = await searchParams;
  return <PurchaseOrdersView locationId={first(query.location_id)} />;
}
