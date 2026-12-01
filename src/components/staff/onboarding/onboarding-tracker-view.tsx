"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowRight, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormCard } from "@/components/ui/form-card";
import { StaffTabBar } from "@/components/staff/staff-header-and-tabs";
import { cn } from "@/lib/utils/cn";
import {
  StaffOnboardingApi,
  type HireListItem,
  type HireResponse,
  type HireStatus,
  type OnboardingOptions,
  type InviteStatus,
  type StoreContext,
} from "@/lib/api/staff-onboarding";
import { ApiClientError } from "@/lib/api/client";
import { addDays, appliesToRole, formatDay, initials } from "./types";

const STATUS_META: Record<HireStatus, { label: string; tone: "neutral" | "info" | "success" | "warning" | "error" }> = {
  DRAFT: { label: "Draft", tone: "neutral" },
  PENDING_APPROVAL: { label: "Waiting for approval", tone: "warning" },
  APPROVED: { label: "Approved", tone: "info" },
  INVITED: { label: "Invite sent", tone: "info" },
  ACCEPTED: { label: "Accepted", tone: "success" },
  ONBOARDING: { label: "Onboarding", tone: "info" },
  ACTIVE: { label: "Active", tone: "success" },
  DECLINED: { label: "Declined", tone: "error" },
  REVOKED: { label: "Revoked", tone: "error" },
  EXPIRED: { label: "Invite expired", tone: "warning" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
};

const TONE_CLASS = {
  neutral: "bg-background-subtle text-text-secondary",
  info: "bg-info-surface text-info",
  success: "bg-success-surface text-success",
  warning: "bg-warning-surface text-warning",
  error: "bg-error-surface text-error",
} as const;

const SENT_OR_LATER = new Set<HireStatus>(["INVITED", "ACCEPTED", "ONBOARDING", "ACTIVE", "EXPIRED"]);
const ACCEPTED_OR_LATER = new Set<HireStatus>(["ACCEPTED", "ONBOARDING", "ACTIVE"]);

export function OnboardingTrackerView() {
  const params = useSearchParams();
  const hireId = params.get("hire");
  return hireId ? <HireTracker hireId={hireId} /> : <HiresInProgress />;
}

// ---------------------------------------------------------------------------
// One hire
// ---------------------------------------------------------------------------

type TimelineItem = { title: string; subtitle: string; status: "done" | "waiting" | "upcoming" };

function HireTracker({ hireId }: { hireId: string }) {
  const router = useRouter();
  const [data, setData] = React.useState<HireResponse | null>(null);
  const [options, setOptions] = React.useState<OnboardingOptions | null>(null);
  const [context, setContext] = React.useState<StoreContext | null>(null);
  const [invite, setInvite] = React.useState<InviteStatus | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [reloadKey, setReloadKey] = React.useState(0);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<{ text: string; error?: boolean } | null>(null);
  const [dialog, setDialog] = React.useState<null | "decline" | "revoke">(null);
  const [reason, setReason] = React.useState("");
  const [shared, setShared] = React.useState<{ code: string; link: string; expiresAt: string } | null>(null);

  const act = async (key: string, run: () => Promise<string>) => {
    setBusy(key);
    setNotice(null);
    try {
      setNotice({ text: await run() });
      setReloadKey((k) => k + 1);
    } catch (e) {
      const body = e instanceof ApiClientError ? (e.response as unknown as { message?: string }) : null;
      setNotice({ text: body?.message ?? "That did not work. Try again.", error: true });
    } finally {
      setBusy(null);
    }
  };

  React.useEffect(() => {
    let cancelled = false;
    Promise.all([StaffOnboardingApi.getHire(hireId), StaffOnboardingApi.getOptions(), StaffOnboardingApi.getInvite(hireId).catch(() => null)])
      .then(async ([hireRes, opts, inviteRes]) => {
        if (cancelled) return;
        setData(hireRes);
        setOptions(opts);
        setInvite(inviteRes);
        if (hireRes.hire.outletId) {
          const ctx = await StaffOnboardingApi.getStoreContext(hireRes.hire.outletId, hireRes.hire.roleId, hireRes.hire.levelId).catch(() => null);
          if (!cancelled) setContext(ctx);
        }
      })
      .catch(() => !cancelled && setError("This hire was not found, or it belongs to a store you do not manage."));
    return () => {
      cancelled = true;
    };
  }, [hireId, reloadKey]);

  if (error) return <ErrorCard message={error} />;
  if (!data || !options) return <Loading text="Loading the hire…" />;

  const { hire } = data;
  const meta = STATUS_META[hire.status];
  const documents = options.documentTypes.filter((d) => appliesToRole(d.requiredForRoleIds, hire.roleId));
  const staffDocs = documents.filter((d) => (hire.documentOwners[d.code] ?? d.defaultOwner) === "STAFF");
  const training = options.trainingModules.filter((t) => appliesToRole(t.requiredForRoleIds, hire.roleId));
  const offerLetter = documents.find((d) => d.verificationMethod === "ESIGN");
  const manager = context?.managers.find((m) => m.userId === hire.reportsToUserId) ?? null;
  const buddy = context?.buddies.find((b) => b.userId === hire.buddyUserId) ?? null;
  const firstShift = context?.firstWeekTemplate.find((t) => t.dayOffset === 0);
  const sent = SENT_OR_LATER.has(hire.status);
  const accepted = ACCEPTED_OR_LATER.has(hire.status);

  const timeline: TimelineItem[] = [
    {
      title: "Invite sent",
      subtitle: hire.sentAt
        ? `${formatTimestamp(hire.sentAt)} · ${deliveryLabel(invite)}`
        : hire.status === "PENDING_APPROVAL"
          ? `Waiting for ${context?.approver.name ?? "the store manager"} to approve`
          : "Not sent yet",
      status: sent ? "done" : hire.status === "PENDING_APPROVAL" || hire.status === "APPROVED" ? "waiting" : "upcoming",
    },
    {
      title: "Signed in to the staff app and set a PIN",
      subtitle: accepted ? "Done" : sent ? "Waiting for them to accept" : "After the invite",
      status: accepted ? "done" : sent ? "waiting" : "upcoming",
    },
    {
      title: staffDocs.length ? `${staffDocs.map((d) => d.name).join(", ")} added` : "Documents added",
      subtitle: "Added in the staff app",
      status: accepted ? "waiting" : "upcoming",
    },
    ...(offerLetter
      ? [
          {
            title: "Offer letter signed",
            subtitle: hire.firstDay ? `Due ${formatDay(addDays(hire.firstDay, offerLetter.dueOffsetDays))}` : "Due before the first day",
            status: sent ? ("waiting" as const) : ("upcoming" as const),
          },
        ]
      : []),
    ...training.map((t) => ({
      title: t.name,
      subtitle: hire.firstDay ? `By ${formatDay(addDays(hire.firstDay, t.dueOffsetDays))}` : t.subtitle,
      status: "upcoming" as const,
    })),
  ];

  return (
    <div className="mx-auto w-full max-w-[1136px] space-y-6">
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-caption text-text-muted">
              <Link href="/staff" className="transition-colors hover:text-text">
                Staff
              </Link>
              <span>/</span>
              <Link href="/staff/onboarding" className="transition-colors hover:text-text">
                Onboarding
              </Link>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2.5">
              <h1 className="text-display-s text-text">{hire.fullName || "New staff"}</h1>
              <span className={cn("inline-flex items-center rounded-[12px] px-2.5 py-0.5 text-caption-bold tnum", TONE_CLASS[meta.tone])}>
                {meta.label}
                {hire.firstDay ? ` · starts ${formatDay(hire.firstDay)}` : ""}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {hire.status === "PENDING_APPROVAL" && (
              <>
                <Button type="button" variant="workspace" size="compact" disabled={busy !== null} onClick={() => setDialog("decline")} className="px-4">
                  Decline
                </Button>
                <Button
                  type="button"
                  variant="default"
                  size="compact"
                  disabled={busy !== null}
                  onClick={() =>
                    void act("approve", async () => {
                      const res = await StaffOnboardingApi.approveHire(hire.id);
                      return `Approved and sent · ${res.employeeCode}`;
                    })
                  }
                  className="px-4"
                >
                  {busy === "approve" ? "Approving…" : "Approve and send"}
                </Button>
              </>
            )}
            {(hire.status === "INVITED" || hire.status === "EXPIRED") && (
              <>
                {hire.status === "INVITED" && (
                  <Button
                    type="button"
                    variant="workspace"
                    size="compact"
                    disabled={busy !== null}
                    onClick={() =>
                      void act("code", async () => {
                        setShared(await StaffOnboardingApi.revealInviteCode(hire.id));
                        return "New code created. Earlier codes and links no longer work.";
                      })
                    }
                    className="px-4"
                  >
                    Show code
                  </Button>
                )}
                <Button
                  type="button"
                  variant="workspace"
                  size="compact"
                  disabled={busy !== null}
                  onClick={() =>
                    void act("resend", async () => {
                      await StaffOnboardingApi.resendInvite(hire.id);
                      return "Invite resent. The old link and code no longer work.";
                    })
                  }
                  className="px-4"
                >
                  {busy === "resend" ? "Resending…" : "Resend invite"}
                </Button>
              </>
            )}
            {["INVITED", "EXPIRED", "ACCEPTED", "ONBOARDING"].includes(hire.status) && (
              <Button type="button" variant="workspace" size="compact" disabled={busy !== null} onClick={() => setDialog("revoke")} className="px-4 text-error">
                Revoke
              </Button>
            )}
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={() => router.push(hire.userId ? `/staff/${hire.userId}` : `/staff/new?hire=${hire.id}`)}
              className="gap-2 px-4"
            >
              <span>{hire.userId ? "Open profile" : "Open draft"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
        {notice && (
          <p role="status" className={cn("text-body-s", notice.error ? "text-error" : "text-text-secondary")}>
            {notice.text}
          </p>
        )}
        {invite?.invite && !invite.smsConfigured && hire.status === "INVITED" && (
          <p className="rounded-[12px] border border-info/20 bg-info-surface p-3 text-body-s text-text">
            Invite texts are not set up on this server, so this invite was not sent by SMS. Use “Show code” to share the
            code in person.
          </p>
        )}
        {shared && (
          <div className="rounded-[16px] border border-success/20 bg-success-surface p-4">
            <p className="text-label-semi text-text">Share this with {hire.fullName ?? "them"} in person</p>
            <p className="mt-1 text-display-s tnum text-text">{shared.code}</p>
            <p className="mt-1 break-all text-caption text-text-secondary">{shared.link}</p>
            <p className="mt-1 text-caption text-text-secondary">Works until {formatTimestamp(shared.expiresAt)}. It is not shown again.</p>
          </div>
        )}
        <StaffTabBar active="people" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Invite" value={meta.label} detail={hire.sentAt ? formatTimestamp(hire.sentAt) : "Not sent yet"} tone={meta.tone} />
        <Kpi
          label="Documents"
          value={`0 of ${documents.length}`}
          detail={`${staffDocs.length} added by them in the app`}
          tone={accepted ? "warning" : "neutral"}
        />
        <Kpi
          label="Training"
          value={`0 of ${training.length}`}
          detail={hire.firstDay && training[0] ? `starts ${formatDay(addDays(hire.firstDay, training[0].dueOffsetDays))}` : "—"}
        />
        <Kpi
          label="First shift"
          value={formatDay(hire.firstDay)}
          detail={[firstShift?.startTime?.slice(0, 5), context?.store.name].filter(Boolean).join(" · ") || "—"}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <FormCard title="Onboarding">
          <div className="space-y-0">
            {timeline.map((item, idx) => (
              <div key={item.title} className="relative flex items-start justify-between gap-4 pb-6 last:pb-0">
                {idx < timeline.length - 1 && (
                  <span aria-hidden="true" className="absolute bottom-0 left-3.5 top-8 w-px bg-border" />
                )}
                <div className="flex items-start gap-3.5">
                  <span
                    className={cn(
                      "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-caption-bold tnum",
                      item.status === "done" && "bg-success text-surface",
                      item.status === "waiting" && "bg-primary text-surface",
                      item.status === "upcoming" && "border border-border bg-surface text-text-muted",
                    )}
                  >
                    {item.status === "done" ? <Check className="h-3.5 w-3.5 stroke-[2.5]" /> : idx + 1}
                  </span>
                  <div>
                    <p className="text-label-semi text-text">{item.title}</p>
                    <p className="mt-0.5 text-caption text-text-secondary tnum">{item.subtitle}</p>
                  </div>
                </div>
                {item.status === "waiting" && (
                  <span className="inline-flex shrink-0 items-center rounded-[12px] bg-warning-surface px-2.5 py-0.5 text-caption-bold text-warning">
                    Waiting
                  </span>
                )}
              </div>
            ))}
          </div>
        </FormCard>

        <div className="space-y-4">
          <FormCard title="Documents">
            <div className="space-y-3.5">
              {documents.map((d) => {
                const owner = hire.documentOwners[d.code] ?? d.defaultOwner;
                return (
                  <div key={d.code} className="flex items-center justify-between gap-3 text-body-s">
                    <span className="text-text-secondary">{d.name}</span>
                    <span className="text-label-semi text-text-secondary">
                      {owner === "HQ" ? "HQ adds it" : accepted ? "Not added yet" : "After they accept"}
                    </span>
                  </div>
                );
              })}
            </div>
          </FormCard>

          <FormCard title="People">
            <div className="space-y-4">
              <Person
                name={manager?.name ?? context?.approver.name ?? null}
                role={manager ? `Manager · ${manager.roleLabel}` : "Approves new hires"}
              />
              <Person name={buddy?.name ?? null} role="Buddy" emptyText="No buddy chosen" />
            </div>
          </FormCard>
        </div>
      </div>
      {dialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-inverse/45 p-4" onClick={() => setDialog(null)}>
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[480px] rounded-[24px] border border-border bg-surface p-6 shadow-floating"
          >
            <h2 className="text-heading-s text-text">{dialog === "decline" ? "Decline this hire?" : "Revoke this invite?"}</h2>
            <p className="mt-1.5 text-body-s text-text-secondary">
              {dialog === "decline"
                ? "The person who drafted it can fix it and send it again."
                : "The link and code stop working, their access is removed and their draft shifts are cancelled."}
            </p>
            <textarea
              rows={3}
              value={reason}
              maxLength={500}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason (shared with the team)"
              className="mt-4 w-full rounded-[12px] border border-border-input p-3 text-body-s text-text outline-none focus:border-2 focus:border-primary"
            />
            <div className="mt-4 flex justify-end gap-2.5">
              <Button type="button" variant="workspace" size="compact" onClick={() => setDialog(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="compact"
                disabled={reason.trim().length < 3 || busy !== null}
                onClick={() => {
                  const kind = dialog;
                  setDialog(null);
                  void act(kind, async () => {
                    if (kind === "decline") await StaffOnboardingApi.declineHire(hire.id, reason.trim());
                    else await StaffOnboardingApi.revokeHire(hire.id, reason.trim());
                    setReason("");
                    return kind === "decline" ? "Hire declined" : "Invite revoked";
                  });
                }}
              >
                {dialog === "decline" ? "Decline" : "Revoke"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Drafts and hires in progress
// ---------------------------------------------------------------------------

function HiresInProgress() {
  const router = useRouter();
  const [items, setItems] = React.useState<HireListItem[] | null>(null);
  const [cursor, setCursor] = React.useState<string | null>(null);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    StaffOnboardingApi.listHires({ limit: 25 })
      .then((res) => {
        setItems(res.items);
        setCursor(res.nextCursor);
      })
      .catch(() => setError("Could not load hires in progress."));
  }, []);

  const loadMore = async () => {
    if (!cursor) return;
    setLoadingMore(true);
    try {
      const res = await StaffOnboardingApi.listHires({ limit: 25, cursor });
      setItems((prev) => [...(prev ?? []), ...res.items]);
      setCursor(res.nextCursor);
    } finally {
      setLoadingMore(false);
    }
  };

  if (error) return <ErrorCard message={error} />;
  if (!items) return <Loading text="Loading hires…" />;

  return (
    <div className="mx-auto w-full max-w-[1136px] space-y-6">
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-caption text-text-muted">
              <Link href="/staff" className="transition-colors hover:text-text">
                Staff
              </Link>
              <span>/</span>
              <span className="text-text-secondary">Onboarding</span>
            </div>
            <h1 className="mt-1 text-display-s text-text">Drafts and new hires</h1>
          </div>
          <Button type="button" variant="default" size="compact" onClick={() => router.push("/staff/new")} className="px-4">
            Invite staff
          </Button>
        </div>
        <StaffTabBar active="people" />
      </div>

      <div className="overflow-hidden rounded-[16px] border border-border bg-surface shadow-card">
        {items.length === 0 ? (
          <p className="p-6 text-body-s text-text-secondary">No drafts or hires in progress.</p>
        ) : (
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-border bg-background-subtle text-left">
                <th className="px-6 py-2.5 text-overline uppercase text-text-muted">NAME</th>
                <th className="px-4 py-2.5 text-overline uppercase text-text-muted">ROLE</th>
                <th className="px-4 py-2.5 text-overline uppercase text-text-muted">STORE</th>
                <th className="px-4 py-2.5 text-overline uppercase text-text-muted">FIRST DAY</th>
                <th className="px-6 py-2.5 text-overline uppercase text-text-muted">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((h) => {
                const meta = STATUS_META[h.status];
                const href = h.status === "DRAFT" || h.status === "DECLINED" ? `/staff/new?hire=${h.id}` : `/staff/onboarding?hire=${h.id}`;
                return (
                  <tr key={h.id} className="cursor-pointer hover:bg-background-subtle" onClick={() => router.push(href)}>
                    <td className="px-6 py-3">
                      <p className="text-label-semi text-text">{h.fullName || "Unnamed draft"}</p>
                      <p className="text-caption text-text-secondary tnum">{h.phoneMasked ?? "No phone yet"}</p>
                    </td>
                    <td className="px-4 py-3 text-body-s text-text-secondary">{h.roleName ?? "—"}</td>
                    <td className="px-4 py-3 text-body-s text-text-secondary">{h.store?.name ?? "—"}</td>
                    <td className="px-4 py-3 text-body-s text-text-secondary tnum">{formatDay(h.firstDay)}</td>
                    <td className="px-6 py-3">
                      <span className={cn("inline-flex rounded-[12px] px-2.5 py-0.5 text-caption-bold", TONE_CLASS[meta.tone])}>
                        {meta.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {cursor && (
          <div className="border-t border-border p-3 text-center">
            <Button type="button" variant="workspace" size="compact" onClick={() => void loadMore()} disabled={loadingMore}>
              {loadingMore ? "Loading…" : "Load more"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

function Kpi({
  label,
  value,
  detail,
  tone = "neutral",
}: {
  label: string;
  value: string;
  detail: string;
  tone?: keyof typeof TONE_CLASS;
}) {
  return (
    <div
      className={cn(
        "rounded-[16px] border p-4 shadow-card",
        tone === "success" && "border-success/20 bg-success-surface",
        tone === "warning" && "border-warning/20 bg-warning-surface",
        tone === "error" && "border-error/20 bg-error-surface",
        (tone === "neutral" || tone === "info") && "border-border bg-surface",
      )}
    >
      <p className="text-caption text-text-secondary">{label}</p>
      <p className="mt-1 text-heading-s text-text tnum">{value}</p>
      <p className="mt-0.5 text-caption text-text-secondary tnum">{detail}</p>
    </div>
  );
}

function Person({ name, role, emptyText = "Not set" }: { name: string | null; role: string; emptyText?: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-background-subtle text-caption-bold text-text">
        {name ? initials(name) : "–"}
      </div>
      <div>
        <p className="text-label-semi text-text">{name ?? emptyText}</p>
        <p className="text-caption text-text-secondary">{role}</p>
      </div>
    </div>
  );
}

function ErrorCard({ message }: { message: string }) {
  return (
    <div className="mx-auto w-full max-w-[640px] rounded-[16px] border border-border bg-surface p-6 shadow-card">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-error" />
        <div>
          <p className="text-label-semi text-text">{message}</p>
          <Link href="/staff" className="mt-3 inline-block text-label-semi text-primary hover:underline">
            Back to people
          </Link>
        </div>
      </div>
    </div>
  );
}

function Loading({ text }: { text: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-24 text-body-s text-text-secondary">
      <Loader2 className="h-4 w-4 animate-spin" />
      {text}
    </div>
  );
}

function deliveryLabel(invite: InviteStatus | null): string {
  const d = invite?.invite?.deliveryStatus;
  if (!d) return "sent";
  return {
    QUEUED: "SMS queued",
    SENDING: "SMS sending",
    SENT: "SMS sent",
    FAILED: "SMS failed · retrying",
    NOT_CONFIGURED: "not texted · share the code in person",
    SHARED_IN_PERSON: "code shared in person",
  }[d];
}

const timestampFmt = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

function formatTimestamp(iso: string): string {
  return timestampFmt.format(new Date(iso)).replace(",", "");
}
