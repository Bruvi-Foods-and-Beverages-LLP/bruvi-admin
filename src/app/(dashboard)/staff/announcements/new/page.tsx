import { Suspense } from "react";
import { NewAnnouncementView } from "@/components/staff/announcements/new-announcement-view";

export default function NewAnnouncementPage() {
  return (
    <Suspense fallback={null}>
      <NewAnnouncementView />
    </Suspense>
  );
}
