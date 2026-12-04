import { ChecklistEditorView } from "@/components/staff/checklists/checklist-editor-view";

export default async function ChecklistEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ChecklistEditorView checklistId={id} />;
}
