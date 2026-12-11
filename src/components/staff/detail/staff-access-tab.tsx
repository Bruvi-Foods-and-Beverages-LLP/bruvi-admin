"use client";

import * as React from "react";
import Link from "next/link";
import { BellRing, KeyRound, MonitorSmartphone, ShieldCheck, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStaffEvents } from "@/hooks/use-staff-events";
import { appLabel, useStaffCatalog } from "@/lib/api/staff-catalog";
import { errorMessage, type AppKey } from "@/lib/api/staff-management";
import { relativeTime, StaffInsightsApi, type StaffAccessDetails } from "@/lib/api/staff-insights";
import { Chip, Section, TabError, TabLoading, Tile, useTabData } from "./parts";
import { HqSignInSection } from "./hq-sign-in-section";

const SURFACE_LABEL: Record<string, string> = {
  STAFF_APP: "Staff app",
  ADMIN_WEB: "HQ admin",
  POS_TERMINAL: "POS",
  CUSTOMER_APP: "Customer app",
  KDS: "KDS",
};

/**
 * Access & documents, full width: which apps they may use and the change history, the phones
 * they are signed in on (with a sign-out), sessions, push devices, PIN, then documents.
 */
export function StaffAccessTab({
  staffId,
  timezone,
  canManage,
  appsCard,
  documentsCard,
  onToast,
}: {
  staffId: string;
  timezone: string;
  canManage: boolean;
  /** The app access card with its Edit switches (owned by the profile). */
  appsCard: React.ReactNode;
  documentsCard: React.ReactNode;
  onToast: (text: string, error?: boolean) => void;
}) {
  const catalog = useStaffCatalog();
  const { data, error, reload } = useTabData(() => StaffInsightsApi.accessDetails(staffId), [staffId]);
  useStaffEvents(React.useCallback(() => void reload(), [reload]), staffId);
  const [confirming, setConfirming] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  if (error && !data) return <TabError message={error} onRetry={() => void reload()} />;
  if (!data) return <TabLoading />;

  const activePhones = data.staffAppDevices.filter((d) => d.active);
  const staffSessions = data.sessions.find((s) => s.surface === "STAFF_APP");
  const tz = timezone;

  const signOut = async () => {
    setSigningOut(true);
    try {
      const res = await StaffInsightsApi.signOutStaffApp(staffId);
      onToast(res.signedOut ? "Signed out of the staff app. They sign in again with their number." : "They were not signed in.");
      setConfirming(false);
      await reload();
    } catch (e) {
      onToast(errorMessage(e, "Could not sign them out."), true);
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Role" value={data.role.name ?? data.role.code ?? "—"} detail={<Link href="/staff/permissions" className="text-primary hover:underline">See what this role can do →</Link>} />
        <Tile
          label="Staff app"
          value={activePhones.length ? "Signed in" : "Signed out"}
          detail={
            activePhones[0]
              ? `${activePhones[0].model ?? activePhones[0].platform} · ${relativeTime(activePhones[0].lastSeenAt, tz)}`
              : "Not on any phone"
          }
        />
        <Tile
          label="PIN"
          value={data.pin.set ? "Set" : "Not set"}
          detail={data.pin.set ? (data.pin.setAt ? `Since ${relativeTime(data.pin.setAt, tz)}` : "Unlocks the app and till") : "Asked at their next sign-in"}
        />
        <Tile
          label="Last sign-in"
          value={data.lastLoginAt || staffSessions?.lastActivityAt ? relativeTime(staffSessions?.lastActivityAt ?? data.lastLoginAt, tz) : "Never"}
          detail={`${data.sessions.reduce((n, s) => n + s.activeSessions, 0)} active session(s)`}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-4">
          {appsCard}

          <Section title="Access changes" meta={data.accessHistory.length ? `${data.accessHistory.length} apps` : undefined}>
            {data.accessHistory.length === 0 ? (
              <p className="text-body-s text-text-secondary">No access has been given or removed yet.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {data.accessHistory.map((h) => (
                  <li key={h.appKey} className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                      <div className="min-w-0">
                        <p className="text-label-semi text-text">{appLabel(catalog, h.appKey as AppKey)}</p>
                        <p className="text-caption text-text-muted tnum">
                          {[h.isGranted ? "Given" : "Removed", h.updatedBy ? `by ${h.updatedBy}` : null, relativeTime(h.updatedAt, tz), h.scopeLabel]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                    </div>
                    <Chip tone={h.isGranted ? "success" : "error"}>{h.isGranted ? "Granted" : "No access"}</Chip>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {documentsCard}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Section
            title="Staff app phones"
            meta={`${activePhones.length} signed in`}
            actions={
              canManage && activePhones.length > 0 ? (
                confirming ? (
                  <>
                    <Button type="button" variant="workspace" size="compact" onClick={() => setConfirming(false)}>
                      Keep
                    </Button>
                    <Button
                      type="button"
                      variant="default"
                      size="compact"
                      disabled={signingOut}
                      onClick={() => void signOut()}
                      className="bg-error hover:bg-error/90"
                    >
                      {signingOut ? "Signing out…" : "Sign out now"}
                    </Button>
                  </>
                ) : (
                  <button type="button" onClick={() => setConfirming(true)} className="cursor-pointer text-caption-bold text-error hover:underline">
                    Sign out of all phones
                  </button>
                )
              ) : undefined
            }
          >
            {confirming && (
              <p className="rounded-[12px] bg-warning-surface p-3 text-caption text-text">
                Their app closes within a few seconds on every phone. They can sign in again with their phone number, unless their staff app access
                is removed.
              </p>
            )}
            {data.staffAppDevices.length === 0 ? (
              <p className="text-body-s text-text-secondary">Never signed in to the staff app.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {data.staffAppDevices.map((d, i) => (
                  <li key={`${d.installId}-${i}`} className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                      <div className="min-w-0">
                        <p className="text-label-semi text-text">
                          {d.model ?? (d.platform === "ios" ? "iPhone" : d.platform === "android" ? "Android phone" : "Phone")}
                          {d.appVersion ? <span className="text-text-muted"> · v{d.appVersion}</span> : null}
                        </p>
                        <p className="text-caption text-text-muted tnum">
                          {[
                            `Signed in ${relativeTime(d.boundAt, tz)}`,
                            d.active ? `last opened ${relativeTime(d.lastSeenAt, tz)}` : `signed out ${relativeTime(d.revokedAt, tz)}`,
                            d.installId,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                    </div>
                    <Chip tone={d.active ? "success" : "neutral"} dot>
                      {d.active ? "Active" : "Signed out"}
                    </Chip>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <HqSignInSection staffId={staffId} canManage={canManage} onToast={onToast} />

          <Section title="Sessions">
            {data.sessions.length === 0 ? (
              <p className="text-body-s text-text-secondary">No sign-ins recorded.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {data.sessions.map((s) => (
                  <li key={s.surface} className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <MonitorSmartphone className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                      <div>
                        <p className="text-label-semi text-text">{SURFACE_LABEL[s.surface] ?? s.surface}</p>
                        <p className="text-caption text-text-muted tnum">
                          Last active {relativeTime(s.lastActivityAt, tz)} · first {relativeTime(s.firstSeenAt, tz)}
                        </p>
                      </div>
                    </div>
                    <Chip tone={s.activeSessions ? "success" : "neutral"}>
                      {s.activeSessions ? `${s.activeSessions} active` : "None active"}
                    </Chip>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Notifications" meta="Phones that get their shift and task pushes">
            {data.pushDevices.length === 0 ? (
              <p className="text-body-s text-text-secondary">No phone is registered for pushes.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {data.pushDevices.map((d, i) => {
                  const off = Boolean(d.revokedAt);
                  const denied = d.permission && !["granted", "authorized", "provisional"].includes(d.permission.toLowerCase());
                  return (
                    <li key={i} className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                        <div className="min-w-0">
                          <p className="text-label-semi text-text">
                            {d.model ?? d.platform}
                            <span className="text-text-muted"> · {d.audience === "staff" ? "Staff app" : d.audience}</span>
                          </p>
                          <p className="text-caption text-text-muted tnum">
                            {[d.osVersion ? `${d.platform} ${d.osVersion}` : null, d.appVersion ? `v${d.appVersion}` : null, `seen ${relativeTime(d.lastSeenAt, tz)}`]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                      </div>
                      <Chip tone={off ? "neutral" : denied ? "warning" : "success"}>
                        {off ? (d.revokeReason === "signed_out_by_manager" ? "Signed out by manager" : "Off") : denied ? "Blocked on phone" : "On"}
                      </Chip>
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>

          <Section title="Diagnostics">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                <p className="text-body-s text-text">
                  App logging is {data.logging.enabled ? <strong>on</strong> : "off"}
                  {data.logging.enabled && data.logging.by ? ` · switched on by ${data.logging.by}` : ""}. Manage it and read the logs on the
                  Performance tab.
                </p>
              </div>
              <Chip tone={data.logging.enabled ? "success" : "neutral"} dot>
                {data.logging.enabled ? "Logging" : "Off"}
              </Chip>
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

export type { StaffAccessDetails };
