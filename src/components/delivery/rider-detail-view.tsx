"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Clock3, XCircle } from "lucide-react";
import { Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BruviIcon } from "@/components/icons";
import { BruviChartTooltipCard } from "@/components/charts/bruvi-chart-primitives";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ModuleEmptyState, ModuleQueryBody } from "@/components/feedback/module-state";
import { DeliveryModuleHeader, DeliveryTabBar } from "@/components/delivery/delivery-header-and-tabs";
import { RIDER_STATUS_BADGE } from "@/components/delivery/riders-directory-view";
import { cn } from "@/lib/utils/cn";
import {
  clockIst,
  dateIst,
  errorMessage,
  isNotFound,
  isUuid,
  rupees,
  shortStore,
  useRiderDetail,
  useRiderShift,
  useUpdateRider,
  useUpdateRiderDocument,
  type RiderDetail,
} from "@/lib/delivery/fleet-api";

const TONE_BADGE = {
  info: "bg-info-surface text-info",
  success: "bg-success-surface text-success",
  warning: "bg-warning-surface text-warning",
  error: "bg-error-surface text-error",
} as const;

function shortDate(ymd: string) {
  return new Date(`${ymd}T00:00:00+05:30`).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });
}

export function RiderDetailView({ riderId }: { riderId: string }) {
  const valid = isUuid(riderId);
  const detail = useRiderDetail(riderId, valid);
  const r = detail.data;
  const notFound = !valid || isNotFound(detail.error);
  const shift = useRiderShift(riderId);
  const update = useUpdateRider(riderId);
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const runShift = (action: "START" | "END" | "BREAK" | "RESUME", msg: string) =>
    shift.mutate(action === "BREAK" ? { action, breakMinutes: 15 } : { action }, {
      onSuccess: () => showToast(msg),
      onError: (e) => showToast(errorMessage(e)),
    });

  const setOnboarding = (status: RiderDetail["onboardingStatus"], msg: string) =>
    update.mutate(
      { onboardingStatus: status },
      { onSuccess: () => showToast(msg), onError: (e) => showToast(errorMessage(e)) },
    );

  const busy = shift.isPending || update.isPending;

  let actions: React.ReactNode = undefined;
  if (r) {
    const first = r.name.split(" ")[0];
    if (r.onboardingStatus === "ACTIVE") {
      actions = (
        <>
          <Button
            type="button"
            variant="workspace"
            size="compact"
            disabled={busy}
            onClick={() => setOnboarding("SUSPENDED", `${first} is suspended and off auto-assign`)}
            className="px-4"
          >
            Suspend
          </Button>
          {r.shift ? (
            <>
              <Button
                type="button"
                variant="workspace"
                size="compact"
                disabled={busy}
                onClick={() =>
                  r.shift?.onBreak
                    ? runShift("RESUME", `${first} is back from break`)
                    : runShift("BREAK", `${first} is on a 15 min break`)
                }
                className="px-4"
              >
                {r.shift.onBreak ? "End break" : "Start break"}
              </Button>
              <Button
                type="button"
                variant="default"
                size="compact"
                disabled={busy || r.kpis.activeNow > 0}
                title={r.kpis.activeNow > 0 ? "Finish the current drop first" : undefined}
                onClick={() => runShift("END", `${first}'s shift ended`)}
                className="px-4"
              >
                End shift
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="default"
              size="compact"
              disabled={busy}
              onClick={() => runShift("START", `${first} is on shift`)}
              className="px-4"
            >
              Start shift
            </Button>
          )}
        </>
      );
    } else if (r.onboardingStatus !== "OFFBOARDED") {
      actions = (
        <Button
          type="button"
          variant="default"
          size="compact"
          disabled={busy || !r.requiredDocsVerified}
          title={r.requiredDocsVerified ? undefined : "Verify the licence, RC and insurance first"}
          onClick={() => setOnboarding("ACTIVE", `${first} is active and can take orders`)}
          className="px-4"
        >
          {r.onboardingStatus === "SUSPENDED" ? "Reinstate rider" : "Activate rider"}
        </Button>
      );
    }
  }

  return (
    <div className="w-full flex flex-col gap-5 pb-10">
      <DeliveryModuleHeader
        breadcrumb={[
          { label: "Delivery", href: "/delivery" },
          { label: "Riders", href: "/delivery/riders" },
          { label: r?.name ?? (notFound ? "Not found" : "…") },
        ]}
        title={r?.name ?? (notFound ? "Rider not found" : "Rider")}
        badge={
          r ? (
            <span className={cn("inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold tnum", RIDER_STATUS_BADGE[r.status])}>
              {r.statusLabel}
            </span>
          ) : undefined
        }
        subtitle={
          r
            ? [
                r.fleetProvider === "SHADOWFAX" ? "BRUVI delivery · Shadowfax rider" : "BRUVI delivery · own fleet",
                shortStore(r.store),
                `joined ${dateIst(r.joinedOn)}`,
                r.shift ? `on shift since ${clockIst(r.shift.startedAt)}` : "off shift",
              ].join(" · ")
            : undefined
        }
        actions={actions}
      />

      <DeliveryTabBar active="riders" />

      {toastMsg && (
        <div className="flex items-center justify-between rounded-[12px] bg-surface-inverse px-4 py-2.5 text-caption text-text-inverse shadow-floating">
          <span>{toastMsg}</span>
          <button type="button" onClick={() => setToastMsg(null)} className="cursor-pointer text-text-inverse-muted hover:text-text-inverse">
            <BruviIcon name="close" size="inline" />
          </button>
        </div>
      )}

      {notFound ? (
        <Card className="rounded-[16px]">
          <ModuleEmptyState
            icon="users"
            title="Rider not found"
            description="This rider doesn't exist or isn't on a store you manage."
            actionLabel="Back to riders"
            actionHref="/delivery/riders"
          />
        </Card>
      ) : !r ? (
        <ModuleQueryBody error={detail.error} retry={() => detail.refetch()} label="Loading rider…" />
      ) : (
        <RiderBody r={r} onToast={showToast} />
      )}
    </div>
  );
}

function RiderBody({ r, onToast }: { r: RiderDetail; onToast: (m: string) => void }) {
  const router = useRouter();
  const first = r.name.split(" ")[0];
  const docUpdate = useUpdateRiderDocument(r.id);
  const k = r.kpis;
  const diff = k.onTimePct !== null && k.fleetOnTimePct !== null ? Math.round((k.onTimePct - k.fleetOnTimePct) * 10) / 10 : null;
  const chart = r.weeklyOnTime.map((w) => ({ week: shortDate(w.weekStart), pct: w.pct ?? 0, delivered: w.delivered, hasData: w.pct !== null }));
  const minPct = Math.min(r.onTimeTargetPct, ...r.weeklyOnTime.filter((w) => w.pct !== null).map((w) => w.pct as number));
  const yMin = Math.max(0, Math.floor((minPct - 8) / 10) * 10);
  const expiring = r.documents.filter((d) => d.status === "EXPIRES_SOON");
  const pending = r.documents.filter((d) => d.status === "PENDING" || d.status === "REJECTED");
  const e = r.earnings;

  const setDoc = (docType: string, status: "VERIFIED" | "REJECTED", title: string) =>
    docUpdate.mutate(
      { docType, status },
      {
        onSuccess: () => onToast(`${title} ${status === "VERIFIED" ? "verified" : "rejected"}`),
        onError: (err) => onToast(errorMessage(err)),
      },
    );

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-[16px] bg-surface-inverse p-4 text-text-inverse shadow-card">
            <p className="text-caption text-text-inverse-secondary">Rating</p>
            <p className="mt-1.5 text-display-s text-text-inverse tnum">{k.rating === null ? "–" : `${k.rating.toFixed(1)} ★`}</p>
            <p className="mt-2 text-caption text-text-inverse-muted tnum">
              {k.ratedCount} ratings · {k.totalDeliveries} deliveries
            </p>
          </div>

          <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
            <p className="text-caption text-text-secondary">On time</p>
            <p className="mt-1.5 text-display-s text-text tnum">{k.onTimePct === null ? "–" : `${k.onTimePct}%`}</p>
            <p className={cn("mt-2 text-caption tnum", diff === null ? "text-text-muted" : diff >= 0 ? "text-success" : "text-warning")}>
              {diff === null
                ? "Not enough drops yet"
                : `${diff >= 0 ? "▲" : "▼"} ${Math.abs(diff)} pts ${diff >= 0 ? "above" : "below"} the ${k.fleetOnTimePct}% fleet`}
            </p>
          </div>

          <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
            <p className="text-caption text-text-secondary">Drops today</p>
            <p className="mt-1.5 text-display-s text-text tnum">{k.dropsToday}</p>
            <p className="mt-2 text-caption text-text-muted tnum">
              {k.deliveredToday} delivered · {k.activeNow} on the way
            </p>
          </div>

          <div className="rounded-[16px] border border-border bg-surface p-4 shadow-card">
            <p className="text-caption text-text-secondary">This week</p>
            <p className="mt-1.5 text-display-s text-text tnum">{k.dropsThisWeek}</p>
            <p className="mt-2 text-caption text-text-muted">drops · Mon to today</p>
          </div>
        </div>

        <Card className="flex flex-col gap-4 rounded-[16px] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-title text-text">On-time rate · last 8 weeks</h2>
              <p className="mt-0.5 text-caption text-text-secondary">
                Share of {first}’s drops handed over before the promised time
              </p>
            </div>
            <div className="flex items-center gap-4 text-caption text-text-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-primary" />
                {r.name}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-border-strong" />
                {r.onTimeTargetPct}% target
              </span>
            </div>
          </div>

          {r.weeklyOnTime.every((w) => w.pct === null) ? (
            <ModuleEmptyState compact icon="chart" title="No drops yet" description={`${first}'s weekly on-time rate fills in after the first delivery.`} />
          ) : (
            <div className="h-[190px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart} margin={{ top: 12, right: 8, bottom: 4, left: -24 }}>
                  <XAxis dataKey="week" axisLine={false} tickLine={false} tick={{ fill: "#55647a", fontSize: 11 }} />
                  <YAxis domain={[yMin, 100]} hide />
                  <ReferenceLine y={r.onTimeTargetPct} stroke="#bcc6d3" strokeDasharray="4 4" />
                  <Tooltip
                    cursor={{ fill: "rgba(15, 35, 64, 0.04)" }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as (typeof chart)[number];
                      return (
                        <BruviChartTooltipCard
                          title={`Week of ${d.week}`}
                          items={[
                            { label: "On-time", value: d.hasData ? `${d.pct}%` : "–" },
                            { label: "Delivered", value: String(d.delivered) },
                          ]}
                        />
                      );
                    }}
                  />
                  <Bar dataKey="pct" radius={[4, 4, 0, 0]} maxBarSize={44}>
                    {chart.map((_, idx) => (
                      <Cell key={idx} fill={idx === chart.length - 1 ? "#0f2340" : "#1c3a66"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="overflow-hidden rounded-[16px]">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="text-title text-text">Today’s deliveries</h2>
            <span className="text-caption text-text-muted tnum">{k.totalDeliveries} deliveries all time</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[580px] border-collapse">
              <thead>
                <tr className="border-y border-border bg-background-subtle/70 text-left">
                  <th className="px-5 py-2.5 text-overline uppercase text-text-muted">ORDER</th>
                  <th className="px-3 py-2.5 text-overline uppercase text-text-muted">HANDED OVER</th>
                  <th className="px-3 py-2.5 text-overline uppercase text-text-muted">OUTCOME</th>
                  <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">DISTANCE</th>
                  <th className="px-3 py-2.5 text-right text-overline uppercase text-text-muted">FEE</th>
                  <th className="px-5 py-2.5 text-right text-overline uppercase text-text-muted">TIP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {r.today.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => router.push(`/delivery/orders/${row.id}`)}
                    className={cn(
                      "cursor-pointer transition-colors",
                      row.tone === "info" ? "bg-surface-brand/50 hover:bg-surface-brand" : "hover:bg-background-subtle/50",
                    )}
                  >
                    <td className="px-5 py-3 text-label-semi text-text tnum">{row.ref}</td>
                    <td className="px-3 py-3 text-body-s text-text-secondary tnum">
                      {row.handedOverAt ? clockIst(row.handedOverAt) : row.etaAt ? `ETA ${clockIst(row.etaAt)}` : "—"}
                    </td>
                    <td className="px-3 py-3">
                      <span className={cn("inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold", TONE_BADGE[row.tone])}>
                        {row.outcome}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right text-body-s text-text-secondary tnum">
                      {row.distanceKm === null ? "—" : `${row.distanceKm} km`}
                    </td>
                    <td className="px-3 py-3 text-right text-label-semi text-text tnum">{rupees(row.feePaise)}</td>
                    <td className="px-5 py-3 text-right text-label-semi text-category-coffee tnum">
                      {row.tipPaise > 0 ? rupees(row.tipPaise) : "–"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {r.today.length === 0 && (
              <ModuleEmptyState
                compact
                icon="delivery"
                title="No drops today"
                description={r.shift ? `${first} is on shift and hasn't taken an order yet.` : `${first} hasn't been on shift today.`}
              />
            )}
          </div>
        </Card>
      </div>

      <div className="flex flex-col gap-4">
        <Card className="flex flex-col gap-4 rounded-[16px] p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-brand text-label-semi text-primary">
              {r.initials}
            </span>
            <div>
              <p className="text-label-semi text-text">{r.name}</p>
              <p className="text-caption text-text-secondary tnum">
                Rider · {r.code} · {shortStore(r.store)}
              </p>
            </div>
          </div>

          <div className="space-y-2.5 border-t border-border pt-3 text-body-s">
            {[
              ["Phone", r.phoneMasked ?? "—"],
              ["Joined", dateIst(r.joinedOn)],
              [
                "Shift today",
                r.shift
                  ? `Since ${clockIst(r.shift.startedAt)}${r.shift.onBreak ? ` · on break${r.shift.breakUntil ? ` till ${clockIst(r.shift.breakUntil)}` : ""}` : ""}`
                  : "Off shift",
              ],
              ["Vehicle", r.vehicleLabel],
              ["App language", r.appLanguage],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3">
                <span className="text-text-secondary">{label}</span>
                <span className="text-right text-label-semi text-text tnum">{value}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col gap-4 rounded-[16px] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-title text-text">Documents</h2>
            {expiring.length > 0 ? (
              <span className="inline-flex items-center rounded-[12px] bg-warning-surface px-2.5 py-0.5 text-caption-bold text-warning">
                {expiring.length} expires soon
              </span>
            ) : pending.length > 0 ? (
              <span className="inline-flex items-center rounded-[12px] bg-info-surface px-2.5 py-0.5 text-caption-bold text-info">
                {pending.length} to verify
              </span>
            ) : (
              <span className="inline-flex items-center rounded-[12px] bg-success-surface px-2.5 py-0.5 text-caption-bold text-success">
                All verified
              </span>
            )}
          </div>

          <div className="space-y-3">
            {r.documents.map((doc) => {
              const warn = doc.status === "EXPIRES_SOON";
              const open = doc.status === "PENDING" || doc.status === "REJECTED";
              return (
                <div
                  key={doc.type}
                  className={cn("flex items-start justify-between gap-3 rounded-[12px] p-3", warn ? "bg-warning-surface" : "bg-background-subtle/50")}
                >
                  <div className="flex items-start gap-2.5">
                    {warn ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                    ) : doc.status === "VERIFIED" ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    ) : doc.status === "REJECTED" ? (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-error" />
                    ) : (
                      <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                    )}
                    <div>
                      <p className="text-label-semi text-text">{doc.title}</p>
                      <p className={cn("text-caption", warn ? "text-warning" : "text-text-secondary")}>
                        {[
                          doc.numberMasked,
                          doc.status === "PENDING"
                            ? "Waiting for verification"
                            : doc.status === "REJECTED"
                              ? "Rejected · ask for a new copy"
                              : doc.validTo
                                ? `${warn ? "Expires" : "Valid to"} ${dateIst(doc.validTo)}`
                                : "Verified",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                  </div>
                  {open && (
                    <div className="flex shrink-0 items-center gap-3">
                      <button
                        type="button"
                        disabled={docUpdate.isPending}
                        onClick={() => setDoc(doc.type, "VERIFIED", doc.title)}
                        className="cursor-pointer text-caption-bold text-primary hover:underline disabled:opacity-50"
                      >
                        Verify
                      </button>
                      {doc.status === "PENDING" && (
                        <button
                          type="button"
                          disabled={docUpdate.isPending}
                          onClick={() => setDoc(doc.type, "REJECTED", doc.title)}
                          className="cursor-pointer text-caption-bold text-error hover:underline disabled:opacity-50"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <p className="text-caption text-text-muted">
            A rider is taken off auto-assign the day a document expires.
            {expiring[0]?.validTo
              ? ` ${first} will stop receiving orders on ${dateIst(expiring[0].validTo)} unless a new copy is verified.`
              : ""}
          </p>
        </Card>

        <Card className="flex flex-col gap-3 rounded-[16px] p-5">
          <div>
            <h2 className="text-title text-text">This week’s earnings</h2>
            <p className="mt-0.5 text-caption text-text-secondary tnum">
              {e.drops} drops · {dateIst(e.weekStart)} to today · paid {dateIst(e.payDate)}
            </p>
          </div>

          <div className="space-y-2 text-body-s">
            <div className="flex items-center justify-between">
              <span className="text-text-secondary tnum">
                Base · {e.drops} × {rupees(e.riderBasePaise)}
              </span>
              <span className="text-label-semi text-text tnum">{rupees(e.basePaise)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-text-secondary">
                Distance · {rupees(e.riderPerKmPaise)}/km beyond {e.riderFreeKm} km
              </span>
              <span className="text-label-semi text-text tnum">{rupees(e.distancePaise)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-text-secondary">Incentives</span>
              <span className="text-label-semi text-text tnum">{rupees(e.incentivesPaise)}</span>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-[12px] bg-surface-warm px-3.5 py-2.5">
            <span className="text-caption-bold text-category-coffee">Tips · passed through whole</span>
            <span className="text-label-semi text-category-coffee tnum">{rupees(e.tipsPaise)}</span>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3">
            <span className="text-label-semi text-text">Due {dateIst(e.payDate)}</span>
            <span className="text-heading-s text-text tnum">{rupees(e.totalPaise)}</span>
          </div>

          <Link href="/delivery/payouts" className="text-label-semi text-primary hover:underline">
            Open the weekly payout run →
          </Link>
        </Card>
      </div>
    </div>
  );
}
