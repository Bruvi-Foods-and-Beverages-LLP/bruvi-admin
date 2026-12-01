import { IncidentDetailView } from "@/components/delivery/incident-detail-view";

export default async function DeliveryIncidentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <IncidentDetailView incidentId={id} />;
}
