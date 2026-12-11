import type { Metadata } from "next";
import { WarehouseDirectoryView } from "@/components/warehouse/warehouse-directory-view";

export const metadata: Metadata = { title: "Suppliers · Warehouse · BRUVI HQ" };

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export default async function WarehousePage({
  searchParams,
}: {
  searchParams: Promise<{ location_id?: string | string[] }>;
}) {
  const query = await searchParams;
  return (
    <WarehouseDirectoryView
      locationId={first(query.location_id)}
      resource="suppliers"
    />
  );
}
