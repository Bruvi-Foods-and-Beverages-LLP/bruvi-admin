import { Suspense } from "react";
import { OnboardingTrackerView } from "@/components/staff/onboarding/onboarding-tracker-view";

export default function StaffOnboardingPage() {
  return (
    <Suspense fallback={null}>
      <OnboardingTrackerView />
    </Suspense>
  );
}
