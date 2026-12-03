import { ChecklistScheduleView } from "@/components/staff/checklists/checklist-schedule-view";

export default async function ChecklistSchedulePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ChecklistScheduleView checklistId={id} />;
}
