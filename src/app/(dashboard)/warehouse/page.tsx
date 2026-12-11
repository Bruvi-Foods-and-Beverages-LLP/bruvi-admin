import type { Metadata } from "next";
import { WarehouseOverviewView } from "@/components/warehouse/warehouse-overview-view";

export const metadata: Metadata = {
  title: "Warehouse & Logistics · BRUVI HQ",
  description:
    "Central depot stock value, dock schedule, zone pallet capacity, and operational alerts.",
};

export default async function WarehousePage({
  searchParams,
}: {
  searchParams: Promise<{ location_id?: string | string[] }>;
}) {
  const { location_id } = await searchParams;
  return (
    <WarehouseOverviewView
      locationId={Array.isArray(location_id) ? location_id[0] : location_id}
    />
  );
}
