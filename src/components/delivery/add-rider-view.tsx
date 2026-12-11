"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, CheckCircle2, Clock, Lock, XCircle } from "lucide-react";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField, FormInput, FormSelect } from "@/components/ui/form-field";
import { ModuleEmptyState } from "@/components/feedback/module-state";
import { DeliveryModuleHeader, DeliveryTabBar } from "@/components/delivery/delivery-header-and-tabs";
import { cn } from "@/lib/utils/cn";
import {
  dateIst,
  errorMessage,
  rupees,
  shortStore,
  useCreateRider,
  useDeliverySettings,
  useDeliveryZones,
  useRiderDetail,
  useUpdateRider,
  useUpdateRiderDocument,
  type CreateRiderInput,
  type RiderDetail,
  type ZoneItem,
} from "@/lib/delivery/fleet-api";

const LANGUAGES = ["English", "Kannada", "Hindi", "Tamil", "Malayalam", "Telugu", "Marathi"];
const VEHICLES: Array<{ value: CreateRiderInput["vehicleType"]; label: string }> = [
  { value: "BIKE", label: "Bike" },
  { value: "SCOOTER", label: "Scooter" },
  { value: "EV", label: "EV" },
  { value: "BICYCLE", label: "Bicycle" },
];
const REQUIRED_DOCS = ["DRIVING_LICENCE", "VEHICLE_RC", "INSURANCE"];
const PHONE_RE = /^(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/;
const REG_RE = /^[A-Z]{2}[-\s]?\d{1,2}[-\s]?[A-Z]{0,3}[-\s]?\d{1,4}$/;

function zoneMeta(z: ZoneItem) {
  if (z.status !== "ACTIVE") return z.statusNote || (z.status === "PAUSED" ? "BRUVI delivery paused" : "Not delivering yet");
  return [z.radiusKm !== null ? `${z.radiusKm} km` : null, z.zonesCount ? `${z.zonesCount} zones` : null, `${z.ridersCount} riders`]
    .filter(Boolean)
    .join(" · ");
}

export function AddRiderView() {
  const [createdId, setCreatedId] = React.useState<string | null>(null);
  return createdId ? <DocumentsStep riderId={createdId} /> : <DetailsStep onCreated={setCreatedId} />;
}

function DetailsStep({ onCreated }: { onCreated: (id: string) => void }) {
  const zones = useDeliveryZones();
  const settings = useDeliverySettings();
  const create = useCreateRider();
  const [fullName, setFullName] = React.useState("");
  const [dob, setDob] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [language, setLanguage] = React.useState("English");
  const [vehicleType, setVehicleType] = React.useState<CreateRiderInput["vehicleType"]>("BIKE");
  const [regNumber, setRegNumber] = React.useState("");
  const [homeOutletId, setHomeOutletId] = React.useState("");
  const [showAll, setShowAll] = React.useState(false);
  const [touched, setTouched] = React.useState(false);

  const stores = React.useMemo(
    () => [...(zones.data?.items ?? [])].sort((a, b) => Number(b.status === "ACTIVE") - Number(a.status === "ACTIVE")),
    [zones.data],
  );
  const home = stores.find((s) => s.outletId === homeOutletId) ?? null;
  const visibleStores = showAll ? stores : stores.slice(0, 4);
  const firstName = fullName.trim().split(/\s+/)[0] || "The rider";

  const errors = {
    fullName: fullName.trim().length < 2 ? "Enter the rider's full name" : null,
    phone: !PHONE_RE.test(phone.trim()) ? "Enter a 10-digit Indian mobile number" : null,
    regNumber:
      vehicleType === "BICYCLE"
        ? null
        : !REG_RE.test(regNumber.trim().toUpperCase())
          ? "Enter a registration like KA-03-MH-7742"
          : null,
    home: !homeOutletId ? "Pick a home store" : null,
  };
  const valid = Object.values(errors).every((e) => !e);

  const steps = [
    { label: "Personal details", done: !errors.fullName },
    { label: "Phone number", done: !errors.phone },
    { label: "Vehicle and registration", done: !errors.regNumber },
    { label: home ? `Home store · ${shortStore(home.name)}` : "Home store", done: !errors.home },
    { label: "Documents verified by HQ", done: false },
    { label: `Payout account · ${firstName === "The rider" ? "rider" : firstName} adds it in the app`, done: false },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const currentIdx = steps.findIndex((s) => !s.done);

  const submit = () => {
    setTouched(true);
    if (!valid) return;
    create.mutate(
      {
        fullName: fullName.trim(),
        phone: phone.trim(),
        dateOfBirth: dob || undefined,
        appLanguage: language,
        homeOutletId,
        vehicleType,
        vehicleNumber: vehicleType === "BICYCLE" ? undefined : regNumber.trim().toUpperCase(),
      },
      { onSuccess: (r) => onCreated(r.id) },
    );
  };

  const s = settings.data?.settings;

  return (
    <div className="w-full flex flex-col gap-5 pb-10">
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
            <Button asChild variant="workspace" size="compact" className="px-4">
              <Link href="/delivery/riders">Cancel</Link>
            </Button>
            <Button type="button" variant="default" size="compact" onClick={submit} disabled={create.isPending} className="px-4">
              {create.isPending ? "Saving…" : "Save and check documents"}
            </Button>
          </>
        }
      />

      <DeliveryTabBar active="riders" />

      {create.error && (
        <div role="alert" className="rounded-[12px] border border-error/20 bg-error-surface px-4 py-2.5 text-caption text-error">
          {errorMessage(create.error)}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <h2 className="text-title text-text">Personal details</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Full name" error={touched ? errors.fullName ?? undefined : undefined}>
                <FormInput className="h-12 px-4" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Deepak Rao" />
              </FormField>
              <FormField label="Date of birth">
                <FormInput className="h-12 px-4" type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
              </FormField>
              <FormField label="Phone · used to sign in to the rider app" error={touched ? errors.phone ?? undefined : undefined}>
                <FormInput
                  className="h-12 px-4 tnum"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98451 20774"
                />
              </FormField>
              <FormField label="Rider app language">
                <FormSelect className="h-12 px-4" value={language} onChange={(e) => setLanguage(e.target.value)}>
                  {LANGUAGES.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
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
                  {VEHICLES.map((vt) => (
                    <button
                      key={vt.value}
                      type="button"
                      onClick={() => setVehicleType(vt.value)}
                      className={cn(
                        "h-12 flex-1 cursor-pointer rounded-[12px] border text-label-semi transition-colors",
                        vehicleType === vt.value
                          ? "border-primary bg-primary text-text-inverse"
                          : "border-border-input bg-surface text-text hover:bg-background-subtle",
                      )}
                    >
                      {vt.label}
                    </button>
                  ))}
                </div>
              </div>

              <FormField label="Registration number" error={touched ? errors.regNumber ?? undefined : undefined}>
                <FormInput
                  className="h-12 px-4 tnum uppercase"
                  value={regNumber}
                  disabled={vehicleType === "BICYCLE"}
                  onChange={(e) => setRegNumber(e.target.value)}
                  placeholder={vehicleType === "BICYCLE" ? "Not needed for a bicycle" : "KA-03-MH-7742"}
                />
              </FormField>
            </div>
          </Card>

          <Card className="flex flex-col gap-4 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">Home store</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                Auto-assign offers {firstName === "The rider" ? "the rider" : firstName} orders from this store first, then its wider pool.
              </p>
            </div>

            {zones.isPending ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-[68px] animate-pulse rounded-[12px] bg-background-subtle" />
                ))}
              </div>
            ) : stores.length === 0 ? (
              <ModuleEmptyState
                compact
                icon="store"
                title="No stores yet"
                description={zones.error ? errorMessage(zones.error) : "Add a store before onboarding riders."}
              />
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {visibleStores.map((st) => {
                  const selected = homeOutletId === st.outletId;
                  return (
                    <button
                      key={st.outletId}
                      type="button"
                      onClick={() => setHomeOutletId(st.outletId)}
                      className={cn(
                        "cursor-pointer rounded-[12px] border p-3 text-left transition-colors",
                        selected ? "border-primary bg-surface-brand" : "border-border bg-surface hover:border-border-input",
                        st.status !== "ACTIVE" && !selected && "bg-background-subtle",
                      )}
                    >
                      <p className="text-label-semi text-text">{shortStore(st.name)}</p>
                      <p className="mt-1 text-caption text-text-secondary">{zoneMeta(st)}</p>
                    </button>
                  );
                })}
              </div>
            )}
            {touched && errors.home && <p className="text-caption text-error">{errors.home}</p>}

            {stores.length > 4 && (
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="cursor-pointer self-start text-label-semi text-primary hover:underline"
              >
                {showAll ? "Show fewer stores" : `Show all ${stores.length} stores →`}
              </button>
            )}
          </Card>

          <div className="flex items-start gap-3 rounded-[16px] border border-dashed border-border-input bg-background-subtle p-4">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
            <div>
              <p className="text-label-semi text-text">Documents and payout account</p>
              <p className="text-caption text-text-secondary">
                After you save, the rider uploads the licence, RC and insurance in the rider app and you verify them on the next
                step. The rider adds their own bank or UPI details in the app — HQ never sees them.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <h2 className="text-title text-text">Before {firstName === "The rider" ? "the rider" : firstName} can ride</h2>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-track">
              <div className="h-full rounded-full bg-success" style={{ width: `${Math.round((doneCount / steps.length) * 100)}%` }} />
            </div>
            <p className="text-caption text-text-muted tnum">
              {doneCount} of {steps.length} steps done
            </p>
            <div className="space-y-2.5 text-body-s">
              {steps.map((item, i) => (
                <div key={item.label} className="flex items-center gap-2.5">
                  {item.done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                  ) : i === currentIdx ? (
                    <span className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-warning" />
                  ) : (
                    <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-border-input" />
                  )}
                  <span className={cn(i === currentIdx ? "text-label-semi text-text" : "text-text-secondary")}>{item.label}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">How {firstName === "The rider" ? "the rider" : firstName} will be paid</h2>
              <p className="mt-0.5 text-caption text-text-secondary">Shown to the rider in the app before they accept</p>
            </div>
            {s ? (
              <div className="space-y-2 text-body-s">
                <div className="flex items-center justify-between">
                  <span className="text-text-secondary">Base per delivery</span>
                  <span className="text-label-semi text-text tnum">{rupees(s.riderBasePaise)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-text-secondary">Distance beyond {s.riderFreeKm} km</span>
                  <span className="text-label-semi text-text tnum">{rupees(s.riderPerKmPaise)} / km</span>
                </div>
              </div>
            ) : (
              <div className="h-12 animate-pulse rounded-[12px] bg-background-subtle" />
            )}
            <div className="flex items-center justify-between gap-3 rounded-[12px] bg-surface-warm p-3">
              <span className="text-caption-bold text-category-coffee">Tips pass through whole. BRUVI takes nothing.</span>
              <span className="text-label-semi text-category-coffee tnum">100%</span>
            </div>
            <p className="text-caption text-text-muted">Paid every Monday for the week before.</p>
          </Card>

          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <div>
              <h2 className="text-title text-text">{home ? `What ${shortStore(home.name)} delivers` : "Home store rules"}</h2>
              <p className="mt-0.5 text-caption text-text-secondary">The rules the rider will be riding to</p>
            </div>
            {home ? (
              <>
                <div className="space-y-2 text-body-s">
                  {[
                    ["Radius from the store", home.radiusKm !== null ? `${home.radiusKm} km · ${home.zonesCount ?? 0} zones` : "Not set"],
                    ["Delivery hours", home.hours ?? "Store hours"],
                    ["Customer fee by band", home.bands.length ? home.bands.map((b) => rupees(b.feePaise)).join(" · ") : "No bands yet"],
                    ["Riders on the roster", `${home.ridersCount} · this rider makes ${home.ridersCount + 1}`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between gap-3">
                      <span className="text-text-secondary">{k}</span>
                      <span className="text-right text-label-semi text-text tnum">{v}</span>
                    </div>
                  ))}
                </div>
                <Link href={`/delivery/zones?store=${home.outletId}`} className="text-label-semi text-primary hover:underline">
                  Open {shortStore(home.name)} zones →
                </Link>
              </>
            ) : (
              <p className="text-caption text-text-muted">Pick a home store to see its radius, hours and fee bands.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function DocumentsStep({ riderId }: { riderId: string }) {
  const router = useRouter();
  const detail = useRiderDetail(riderId);
  const docs = useUpdateRiderDocument(riderId);
  const update = useUpdateRider(riderId);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);
  const r = detail.data;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const setDoc = (type: string, status: "VERIFIED" | "REJECTED" | "PENDING") =>
    docs.mutate({ docType: type, status }, { onError: (e) => showToast(errorMessage(e)) });

  const activate = () =>
    update.mutate(
      { onboardingStatus: "ACTIVE" },
      { onSuccess: () => router.push(`/delivery/riders/${riderId}`), onError: (e) => showToast(errorMessage(e)) },
    );

  const required = (r?.documents ?? []).filter((d) => REQUIRED_DOCS.includes(d.type));
  const requiredOk = r?.requiredDocsVerified ?? false;
  const first = r?.name.split(" ")[0] ?? "The rider";

  return (
    <div className="w-full flex flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        breadcrumb={[
          { label: "Delivery", href: "/delivery" },
          { label: "Riders", href: "/delivery/riders" },
          { label: "New" },
        ]}
        title={r?.name ?? "New rider"}
        badge={
          <span className="inline-flex items-center rounded-[12px] bg-warning-surface px-2.5 py-0.5 text-caption-bold text-warning">
            Checking documents
          </span>
        }
        actions={
          <>
            <Button asChild variant="workspace" size="compact" className="px-4">
              <Link href={`/delivery/riders/${riderId}`}>Finish later</Link>
            </Button>
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={activate}
              disabled={!requiredOk || update.isPending}
              title={requiredOk ? undefined : "Verify the licence, RC and insurance first"}
              className="gap-2 px-4"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Approve and activate</span>
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-border bg-surface px-5 py-3.5 shadow-card">
        {[
          { num: 1, label: "Details", done: true, active: false },
          { num: 2, label: "Documents", done: requiredOk, active: !requiredOk },
          { num: 3, label: "Training", done: false, active: requiredOk },
          { num: 4, label: "Active", done: false, active: false },
        ].map((s, idx, arr) => (
          <React.Fragment key={s.num}>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-full text-caption-bold tnum",
                  s.done && "bg-success text-text-inverse",
                  s.active && "bg-primary text-text-inverse",
                  !s.done && !s.active && "border border-border bg-surface text-text-muted",
                )}
              >
                {s.done ? <Check className="h-3.5 w-3.5" /> : s.num}
              </span>
              <span className={cn("text-label", s.active ? "text-label-semi text-text" : "text-text-secondary")}>{s.label}</span>
            </div>
            {idx < arr.length - 1 && <div className={cn("hidden h-px flex-1 sm:block", s.done ? "bg-success" : "bg-border")} />}
          </React.Fragment>
        ))}
      </div>

      {toastMsg && (
        <div className="flex items-center justify-between rounded-[12px] bg-surface-inverse px-4 py-2.5 text-caption text-text-inverse shadow-floating">
          <span>{toastMsg}</span>
          <button type="button" onClick={() => setToastMsg(null)} className="cursor-pointer text-text-inverse-muted hover:text-text-inverse">
            <BruviIcon name="close" size="inline" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <Card className="overflow-hidden rounded-[16px]">
          <div className="px-6 py-4">
            <h2 className="text-title text-text">Documents</h2>
            <p className="mt-0.5 text-caption text-text-secondary">Uploaded from the rider app · verify each against the original</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse">
              <thead>
                <tr className="border-y border-border bg-background-subtle/70 text-left">
                  <th className="px-6 py-2.5 text-overline uppercase text-text-muted">DOCUMENT</th>
                  <th className="px-3 py-2.5 text-overline uppercase text-text-muted">NUMBER</th>
                  <th className="px-3 py-2.5 text-overline uppercase text-text-muted">VALID TO</th>
                  <th className="px-6 py-2.5 text-right text-overline uppercase text-text-muted">CHECK</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(r?.documents ?? []).map((doc) => (
                  <tr key={doc.type}>
                    <td className="px-6 py-3.5">
                      <p className="text-label-semi text-text">{doc.title}</p>
                      <p className="text-caption text-text-secondary">{REQUIRED_DOCS.includes(doc.type) ? "Required before the first shift" : "Can follow later"}</p>
                    </td>
                    <td className="px-3 py-3.5 text-body-s text-text tnum">{doc.numberMasked ?? "—"}</td>
                    <td className="px-3 py-3.5 text-body-s text-text-secondary tnum">{doc.validTo ? dateIst(doc.validTo) : "–"}</td>
                    <td className="px-6 py-3.5 text-right">
                      {doc.status === "PENDING" ? (
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            disabled={docs.isPending}
                            onClick={() => setDoc(doc.type, "VERIFIED")}
                            className="cursor-pointer text-caption-bold text-primary hover:underline disabled:opacity-50"
                          >
                            Verify
                          </button>
                          <button
                            type="button"
                            disabled={docs.isPending}
                            onClick={() => setDoc(doc.type, "REJECTED")}
                            className="cursor-pointer text-caption-bold text-error hover:underline disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span
                          className={cn(
                            "inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold",
                            doc.status === "VERIFIED" && "bg-success-surface text-success",
                            doc.status === "EXPIRES_SOON" && "bg-warning-surface text-warning",
                            doc.status === "REJECTED" && "bg-error-surface text-error",
                          )}
                        >
                          {doc.status === "VERIFIED" ? "Verified" : doc.status === "EXPIRES_SOON" ? "Expires soon" : "Rejected"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!r && (
              <div className="p-6">
                {detail.error ? (
                  <p role="alert" className="text-caption text-error">
                    {errorMessage(detail.error)}
                  </p>
                ) : (
                  <div className="h-40 animate-pulse rounded-[12px] bg-background-subtle" />
                )}
              </div>
            )}
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3.5 rounded-[16px] p-5">
            <h2 className="text-title text-text">Can {first} start?</h2>
            <div className="space-y-3">
              {required.map((d) => (
                <div key={d.type} className="flex items-start gap-2.5">
                  {d.status === "VERIFIED" || d.status === "EXPIRES_SOON" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  ) : d.status === "REJECTED" ? (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-error" />
                  ) : (
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-text-secondary" />
                  )}
                  <p className="text-label-semi text-text">
                    {d.title} {d.status === "PENDING" ? "waiting for a check" : d.status === "REJECTED" ? "rejected" : "verified"}
                  </p>
                </div>
              ))}
              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-text-secondary" />
                <div>
                  <p className="text-label-semi text-text">Police verification and bank account</p>
                  <p className="text-caption text-text-secondary">Allowed to start while these are pending</p>
                </div>
              </div>
            </div>
          </Card>

          <Card className="flex flex-col gap-3 rounded-[16px] p-5">
            <h2 className="text-title text-text">Rider</h2>
            <RiderSummary r={r} />
          </Card>
        </div>
      </div>
    </div>
  );
}

function RiderSummary({ r }: { r: RiderDetail | undefined }) {
  if (!r) return <div className="h-24 animate-pulse rounded-[12px] bg-background-subtle" />;
  return (
    <div className="space-y-2.5 text-body-s">
      {[
        ["Code", r.code],
        ["Phone", r.phoneMasked ?? "—"],
        ["Home store", shortStore(r.store)],
        ["Vehicle", r.vehicleLabel],
        ["App language", r.appLanguage],
      ].map(([k, v]) => (
        <div key={k} className="flex items-center justify-between gap-3">
          <span className="text-text-secondary">{k}</span>
          <span className="text-right text-label-semi text-text tnum">{v}</span>
        </div>
      ))}
    </div>
  );
}
