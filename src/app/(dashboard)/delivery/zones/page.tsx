import { DeliveryZonesView } from "@/components/delivery/delivery-zones-view";

export default async function DeliveryZonesPage({ searchParams }: { searchParams: Promise<{ store?: string }> }) {
  const { store } = await searchParams;
  return <DeliveryZonesView initialStoreId={store ?? null} />;
}
