import { StartDeliveryStoreView } from "@/components/delivery/start-delivery-store-view";

export default async function DeliveryZonesNewStorePage({ searchParams }: { searchParams: Promise<{ store?: string }> }) {
  const { store } = await searchParams;
  return <StartDeliveryStoreView storeId={store ?? null} />;
}
