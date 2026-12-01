import { ZoneEditorView } from "@/components/delivery/zone-editor-view";

export default async function DeliveryZoneEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ZoneEditorView storeId={id} />;
}
