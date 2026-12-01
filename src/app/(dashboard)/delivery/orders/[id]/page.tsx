import { DeliveryOrderDetailView } from "@/components/delivery/delivery-order-detail-view";

export default async function DeliveryOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DeliveryOrderDetailView orderId={id} />;
}
