import { RiderDetailView } from "@/components/delivery/rider-detail-view";

export default async function DeliveryRiderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RiderDetailView riderId={id} />;
}
