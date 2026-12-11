import type { Metadata } from "next";
import { SupplierDetailView } from "@/components/warehouse/supplier-detail-view";

export const metadata: Metadata = { title: "Supplier · Warehouse · BRUVI HQ" };

export default async function WarehouseDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ location_id?: string | string[] }>;
}) {
  const [{ id }, { location_id }] = await Promise.all([params, searchParams]);
  return (
    <SupplierDetailView
      supplierId={id}
      locationId={Array.isArray(location_id) ? location_id[0] : location_id}
    />
  );
}
