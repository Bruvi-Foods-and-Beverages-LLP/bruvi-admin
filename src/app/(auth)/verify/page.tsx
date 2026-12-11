import type { Metadata } from "next";
import { TwoStepCard } from "@/features/auth/components/two-step-card";

export const metadata: Metadata = {
  title: "Two-step verification · BRUVI HQ",
  description: "Enter the code emailed to you to finish signing in to BRUVI HQ.",
};

export default function TwoStepVerificationPage() {
  return (
    <main className="min-h-screen w-full flex items-center justify-center bg-[#F5F7FA] text-[#0F2340] font-sans antialiased">
      <TwoStepCard />
    </main>
  );
}
