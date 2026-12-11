import type { Metadata } from "next";
import { CreatePoView } from "@/components/warehouse/create-po-view";

export const metadata: Metadata = {
  title: "New Purchase Order · Warehouse · BRUVI HQ",
};

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export default async function NewWarehousePurchaseOrderPage({
  searchParams,
}: {
  searchParams: Promise<{
    location_id?: string | string[];
    supplier_id?: string | string[];
  }>;
}) {
  const query = await searchParams;
  const locationId = first(query.location_id);
  const supplierId = first(query.supplier_id);
  return (
    <CreatePoView
      key={`${locationId ?? ""}:${supplierId ?? ""}`}
      locationId={locationId}
      initialSupplier={supplierId}
    />
  );
}
