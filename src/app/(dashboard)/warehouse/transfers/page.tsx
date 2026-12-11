import type { Metadata } from "next";
import { WarehouseTransfersView } from "@/components/warehouse/warehouse-transfers-view";

export const metadata: Metadata = {
  title: "Outbound Transfers · Warehouse · BRUVI HQ",
};

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export default async function WarehousePage({
  searchParams,
}: {
  searchParams: Promise<{
    location_id?: string | string[];
    transfer_id?: string | string[];
  }>;
}) {
  const query = await searchParams;
  return (
    <WarehouseTransfersView
      locationId={first(query.location_id)}
      transferId={first(query.transfer_id)}
    />
  );
}
