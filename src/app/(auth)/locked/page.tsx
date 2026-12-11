import type { Metadata } from "next";
import { AccountLockedCard } from "@/features/auth/components/account-locked-card";

export const metadata: Metadata = {
  title: "Account locked · BRUVI HQ",
  description: "This HQ account is locked after too many failed sign-in attempts.",
};

export default function AccountLockedPage() {
  return (
    <main className="min-h-screen w-full flex items-center justify-center bg-[#F5F7FA] text-[#0F2340] font-sans antialiased">
      <AccountLockedCard />
    </main>
  );
}
