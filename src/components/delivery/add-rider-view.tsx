"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Lock,
} from "lucide-react";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField, FormInput, FormSelect } from "@/components/ui/form-field";
import {
  DeliveryModuleHeader,
  DeliveryTabBar,
} from "@/components/delivery/delivery-header-and-tabs";
import { useDeliveryRidersVM } from "@/hooks/use-delivery-viewmodel";
import { cn } from "@/lib/utils/cn";

const HOME_STORE_OPTIONS = [
  { id: "indiranagar", name: "Indiranagar", meta: "5 km · 3 zones · 8 riders", disabled: false },
  { id: "hsr", name: "HSR Layout", meta: "5 km · 3 zones · 6 riders", disabled: false },
  { id: "mg-road", name: "MG Road", meta: "4 km · 2 zones · 5 riders", disabled: false },
  { id: "koramangala", name: "Koramangala", meta: "BRUVI delivery off · store closed till 12 pm", disabled: true },
];

export function AddRiderView() {
  const router = useRouter();
  const { addRider } = useDeliveryRidersVM();
  const [step, setStep] = React.useState<"details" | "documents">("details");
  const [fullName, setFullName] = React.useState("Deepak Rao");
  const [dob, setDob] = React.useState("14 Jul 1998");
  const [phone, setPhone] = React.useState("+91 98451 20774");
  const [language, setLanguage] = React.useState("Kannada");
  const [vehicleType, setVehicleType] = React.useState<"Bike" | "Scooter" | "Bicycle">("Bike");
  const [regNumber, setRegNumber] = React.useState("KA-03-MH-7742");
  const [homeStore, setHomeStore] = React.useState("Indiranagar");
  const [insuranceUploaded, setInsuranceUploaded] = React.useState(false);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const firstName = fullName.trim().split(/\s+/)[0] || "Rider";

  const handleActivate = () => {
    const initials =
      fullName
        .trim()
        .split(/\s+/)
        .map((p) => p[0]?.toUpperCase() ?? "")
        .join("")
        .slice(0, 2) || "DR";
    addRider({
      id: `rdr-${Date.now()}`,
      code: "RDR-0141",
      name: fullName.trim(),
      initials,
      phoneMasked: "+91 • • • • • 20774",
      store: homeStore,
      status: "idle",
      statusLabel: "Idle · newly onboarded",
      dropsToday: 0,
      rating: 5.0,
      totalDeliveries: 0,
      onTimePct: 100,
      dropsThisWeek: 0,
      vehicleLabel: `${vehicleType} · ${regNumber}`,
      joinedDate: "2 Oct 2026",
      shiftToday: `All day · ${homeStore}`,
      weeklyOnTime: [
        { week: "29 Sep", pct: 100 },
      ],
      documents: [],
      earnings: { base: 0, distance: 0, incentives: 0, tips: 0, total: 0 },
    });
    router.push("/delivery/riders");
  };

  if (step === "documents") {
    return (
      <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
        <DeliveryModuleHeader
          breadcrumb={[
            { label: "Delivery", href: "/delivery" },
            { label: "Riders", href: "/delivery/riders" },
            { label: "New" },
          ]}
          title={fullName}
          badge={
            <span className="inline-flex items-center rounded-[12px] bg-warning-surface px-2.5 py-0.5 text-caption-bold text-warning">
              Checking documents
            </span>
          }
          actions={
            <>
              <Button
                type="button"
                variant="workspace"
                size="compact"
                onClick={() => setStep("details")}
                className="px-4"
              >
                Reject
              </Button>
              <Button
                type="button"
                variant="default"
                size="compact"
                onClick={handleActivate}
                className="gap-2 px-4"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Approve and activate</span>
              </Button>
            </>
          }
        />

        {/* 4-Step Horizontal Stepper (A164.1) */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-border bg-surface px-5 py-3.5 shadow-card">
          {[
            { num: 1, label: "Details", done: true, active: false },
            { num: 2, label: "Documents", done: false, active: true },
            { num: 3, label: "Training", done: false, active: false },
            { num: 4, label: "Active", done: false, active: false },
          ].map((s, idx, arr) => (
            <React.Fragment key={s.num}>
              <button
                type="button"
                onClick={() => s.num === 1 && setStep("details")}
                className="flex cursor-pointer items-center gap-2"
              >
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full text-caption-bold tnum",
                    s.done && "bg-success text-text-inverse",
                    s.active && "bg-primary text-text-inverse",
                    !s.done &&
                      !s.active &&
                      "border border-border bg-surface text-text-muted",
                  )}
                >
                  {s.done ? <Check className="h-3.5 w-3.5" /> : s.num}
                </span>
                <span
                  className={cn(
                    "text-label",
                    s.active ? "text-label-semi text-text" : "text-text-secondary",
                  )}
                >
                  {s.label}
                </span>
              </button>
              {idx < arr.length - 1 && (
                <div
                  className={cn(
                    "hidden h-px flex-1 sm:block",
                    s.done ? "bg-success" : "bg-border",
                  )}
                />
              )}
            </React.Fragment>
          ))}
        </div>

        {/* A164.1 2-Column Body */}
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
          <Card className="overflow-hidden rounded-[16px]">
            <div className="px-6 py-4">
              <h2 className="text-title text-text">Documents</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                Uploaded from the rider app · checked against government records
                where possible
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse">
                <thead>
                  <tr className="border-y border-border bg-background-subtle/70 text-left">
                    <th className="px-6 py-2.5 text-overline uppercase text-text-muted">
                      DOCUMENT
                    </th>
                    <th className="px-3 py-2.5 text-overline uppercase text-text-muted">
                      NUMBER
                    </th>
                    <th className="px-3 py-2.5 text-overline uppercase text-text-muted">
                      VALID TO
                    </th>
                    <th className="px-6 py-2.5 text-right text-overline uppercase text-text-muted">
                      CHECK
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[
                    { title: "Driving licence", sub: "Two-wheeler (MCWG)", num: "KA03 • • • • 7712", valid: "Jul 2038", status: "Verified", tone: "success" },
                    { title: "Vehicle RC", sub: `${regNumber} · ${vehicleType.toLowerCase()}`, num: `Owner: ${fullName}`, valid: "–", status: "Verified", tone: "success" },
                    { title: "Vehicle insurance", sub: "Third party", num: "Policy • • 4410", valid: "12 Nov 2026", status: "Expires soon", tone: "warning" },
                    { title: "Police verification", sub: "Bengaluru City Police", num: "Applied 25 Sep", valid: "–", status: "Pending", tone: "muted" },
                    { title: "Bank account", sub: "For weekly payouts", num: "₹1 test transfer", valid: "–", status: "Verified", tone: "success" },
                  ].map((doc) => (
                    <tr key={doc.title}>
                      <td className="px-6 py-3.5">
                        <p className="text-label-semi text-text">{doc.title}</p>
                        <p className="text-caption text-text-secondary">{doc.sub}</p>
                      </td>
                      <td className="px-3 py-3.5 text-body-s text-text tnum">
                        {doc.num}
                      </td>
                      <td className="px-3 py-3.5 text-body-s text-text-secondary tnum">
                        {doc.valid}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold",
                            doc.tone === "success" &&
                              "bg-success-surface text-success",
                            doc.tone === "warning" &&
                              "bg-warning-surface text-warning",
                            doc.tone === "muted" &&
                              "bg-background-subtle text-text-secondary",
                          )}
                        >
                          {doc.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="flex flex-col gap-4">
            <Card className="flex flex-col gap-3.5 rounded-[16px] p-5">
              <h2 className="text-title text-text">Can he start?</h2>
              <div className="space-y-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  <p className="text-label-semi text-text">
                    Licence and RC match the rider
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                  <div>
                    <p className="text-label-semi text-text">
                      Insurance ends 12 Nov
                    </p>
                    <p className="text-caption text-text-secondary">
                      He is asked to renew 15 days before
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-text-secondary" />
                  <div>
                    <p className="text-label-semi text-text">
                      Police verification pending
                    </p>
                    <p className="text-caption text-text-secondary">
                      Allowed to start; usually 10–14 days
                    </p>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="flex flex-col gap-3 rounded-[16px] p-5">
              <h2 className="text-title text-text">Kit</h2>
              <div className="space-y-2.5 text-body-s">
                <div className="flex items-center justify-between">
                  <span className="text-text-secondary">Insulated bag</span>
                  <span className="text-label-semi text-text tnum">
                    Issued · BAG-IND-031
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-text-secondary">T-shirts</span>
                  <span className="text-label-semi text-text tnum">2</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-text-secondary">Training</span>
                  <span className="text-label-semi text-text">
                    Food safety video · 18 min
                  </span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[1136px] flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        breadcrumb={[
          { label: "Delivery", href: "/delivery" },
          { label: "Riders", href: "/delivery/riders" },
          { label: "Add rider" },
        ]}
        title="Add rider"
        subtitle="Onboarding a rider to the BRUVI own fleet. Swiggy and Zomato riders are managed by the partner, not here."
        actions={
          <>
            <Button
              type="button"
              variant="workspace"
              size="compact"
              onClick={() => showToast("Saved rider onboarding draft")}
              className="px-4"
            >
              Save draft
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={() => setStep("documents")}
              className="px-4"
            >
              Send app invite
            </Button>
          </>
        }
      />

      <DeliveryTabBar active="riders" />

      {toastMsg && (
        <div className="flex items-center justify-between rounded-[12px] bg-surface-inverse px-4 py-2.5 text-caption text-text-inverse shadow-floating">
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="cursor-pointer text-text-inverse-muted hover:text-text-inverse"
          >
            <BruviIcon name="close" size="inline" />
          </button>
        </div>
      )}

      {/* A164 2-Column Body */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* Left Column */}
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <h2 className="text-title text-text">Personal details</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Full name">
                <FormInput
                  className="h-12 px-4"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </FormField>
              <FormField label="Date of birth">
                <FormInput
                  className="h-12 px-4"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                />
              </FormField>
              <FormField label="Phone · used to sign in to the rider app">
                <div className="relative">
                  <FormInput
                    className="h-12 px-4 pr-32 tnum"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                  <span className="absolute top-1/2 right-3 -translate-y-1/2 rounded-[12px] bg-success-surface px-2.5 py-0.5 text-caption-bold text-success tnum">
                    OTP verified 9:36 am
                  </span>
                </div>
              </FormField>
              <FormField label="Rider app language">
                <FormSelect
                  className="h-12 px-4"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                >
                  <option value="Kannada">Kannada</option>
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Tamil">Tamil</option>
                </FormSelect>
              </FormField>
            </div>
          </Card>

          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <h2 className="text-title text-text">Vehicle</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-label text-text">Type</p>
                <div className="flex gap-2">
                  {(["Bike", "Scooter", "Bicycle"] as const).map((vt) => (
                    <button
                      key={vt}
                      type="button"
                      onClick={() => setVehicleType(vt)}
                      className={cn(
                        "h-12 flex-1 cursor-pointer rounded-[12px] border text-label-semi transition-colors",
                        vehicleType === vt
                          ? "border-primary bg-primary text-text-inverse"
                          : "border-border-input bg-surface text-text hover:bg-background-subtle",
                      )}
                    >
                      {vt}
                    </button>
                  ))}
                </div>
              </div>

              <FormField label="Registration number">
                <FormInput
                  className="h-12 px-4 tnum"
                  value={regNumber}
                  onChange={(e) => setRegNumber(e.target.value)}
                />
              </FormField>
            </div>
          </Card>

          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">Home store</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                Auto-assign offers {firstName} orders from this store first,
                then its wider pool.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {HOME_STORE_OPTIONS.map((st) => {
                const selected = homeStore === st.name;
                return (
                  <button
                    key={st.id}
                    type="button"
                    disabled={st.disabled}
                    onClick={() => setHomeStore(st.name)}
                    className={cn(
                      "rounded-[12px] border p-3 text-left transition-colors",
                      st.disabled &&
                        "cursor-not-allowed border-border bg-background-subtle opacity-70",
                      !st.disabled &&
                        selected &&
                        "cursor-pointer border-primary bg-surface-brand",
                      !st.disabled &&
                        !selected &&
                        "cursor-pointer border-border bg-surface hover:border-border-input",
                    )}
                  >
                    <p className="text-label-semi text-text">{st.name}</p>
                    <p className="mt-1 text-caption text-text-secondary">
                      {st.meta}
                    </p>
                  </button>
                );
              })}
            </div>

            <Link
              href="/delivery/zones"
              className="text-label-semi text-primary hover:underline"
            >
              Show all 12 stores →
            </Link>
          </Card>

          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">Documents</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                All three must be verified before {firstName} can accept his
                first order.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between rounded-[12px] border border-border p-3.5">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  <div>
                    <p className="text-label-semi text-text">Driving licence</p>
                    <p className="text-caption text-text-secondary">
                      licence-deepak-rao.pdf · uploaded 9:38 am · auto-checked
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep("documents")}
                  className="cursor-pointer text-label-semi text-primary hover:underline"
                >
                  Replace
                </button>
              </div>

              <div className="flex items-center justify-between rounded-[12px] border border-border p-3.5">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  <div>
                    <p className="text-label-semi text-text">Vehicle RC</p>
                    <p className="text-caption text-text-secondary">
                      rc-ka03mh7742.jpg · uploaded 9:39 am · matches
                      registration
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep("documents")}
                  className="cursor-pointer text-label-semi text-primary hover:underline"
                >
                  Replace
                </button>
              </div>

              <div className="flex items-center justify-between rounded-[12px] border border-warning/30 bg-warning-surface p-3.5">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="h-4 w-4 text-warning" />
                  <div>
                    <p className="text-label-semi text-text">Insurance</p>
                    <p className="text-caption text-warning">
                      {insuranceUploaded
                        ? "policy-deepak-2026.pdf uploaded · ready for check"
                        : "Not uploaded yet · required before the first shift"}
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="workspace"
                  size="compact"
                  onClick={() => {
                    setInsuranceUploaded(true);
                    setStep("documents");
                  }}
                >
                  Upload
                </Button>
              </div>
            </div>
          </Card>

          <div className="flex items-start gap-3 rounded-[16px] border border-dashed border-border-input bg-background-subtle p-4">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
            <div>
              <p className="text-label-semi text-text">Payout account</p>
              <p className="text-caption text-text-secondary">
                Unlocks once all three documents are verified. {firstName} adds
                his own bank or UPI details in the rider app — HQ never sees
                them.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column (400px) */}
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <h2 className="text-title text-text">Before {firstName} can ride</h2>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-track">
              <div className="h-full w-4/6 rounded-full bg-success" />
            </div>
            <p className="text-caption text-text-muted tnum">4 of 6 steps done</p>
            <div className="space-y-2.5 text-body-s">
              {[
                { label: "Personal details", state: "done" },
                { label: "Phone verified", state: "done" },
                { label: "Vehicle and registration", state: "done" },
                { label: `Home store · ${homeStore}`, state: "done" },
                { label: "Insurance document", state: "current" },
                { label: `Payout account · ${firstName} adds it in the app`, state: "todo" },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2.5">
                  {item.state === "done" && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                  )}
                  {item.state === "current" && (
                    <span className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-warning" />
                  )}
                  {item.state === "todo" && (
                    <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-border-input" />
                  )}
                  <span
                    className={cn(
                      item.state === "current"
                        ? "text-label-semi text-text"
                        : "text-text-secondary",
                    )}
                  >
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">
                How {firstName} will be paid
              </h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                Shown to the rider in the app before he accepts
              </p>
            </div>
            <div className="space-y-2 text-body-s">
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Base per delivery</span>
                <span className="text-label-semi text-text tnum">₹22</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">
                  Distance beyond 2 km
                </span>
                <span className="text-label-semi text-text tnum">₹6 / km</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Surge in rain</span>
                <span className="text-label-semi text-text tnum">×1.5</span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-[12px] bg-surface-warm p-3">
              <span className="text-caption-bold text-category-coffee">
                Tips pass through whole. BRUVI takes nothing.
              </span>
              <span className="text-label-semi text-category-coffee tnum">
                100%
              </span>
            </div>
            <p className="text-caption text-text-muted">
              Paid every Monday for the week before. {firstName}’s first run
              would be Mon 5 Oct if he rides this weekend.
            </p>
          </Card>

          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">
                What {homeStore} delivers
              </h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                The rules {firstName} will be riding to
              </p>
            </div>
            <div className="space-y-2 text-body-s">
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">
                  Radius from the store
                </span>
                <span className="text-label-semi text-text tnum">
                  5 km · 3 zones
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">Delivery hours</span>
                <span className="text-label-semi text-text tnum">
                  8:00 am – 10:00 pm
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">
                  Customer fee by band
                </span>
                <span className="text-label-semi text-text tnum">
                  ₹39 · ₹49 · ₹59
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-secondary">
                  Riders on the roster
                </span>
                <span className="text-label-semi text-text tnum">
                  8 · {firstName} makes 9
                </span>
              </div>
            </div>
            <Link
              href="/delivery/zones"
              className="text-label-semi text-primary hover:underline"
            >
              Open {homeStore} zones →
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
