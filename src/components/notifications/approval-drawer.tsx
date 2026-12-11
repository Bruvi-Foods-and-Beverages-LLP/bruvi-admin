"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ModuleEmptyState, ModuleQueryBody } from "@/components/feedback/module-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { apiClient } from "@/lib/api/client";
import { APPROVAL_LABELS, approvalDetailPath, submitApproval, type Approval, type ApprovalDetail } from "@/lib/notifications/admin-inbox";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/formatters";
import { useAuthStore } from "@/stores/use-auth-store";

const STATUS = {
  pending: ["Awaiting approval", "bg-warning-surface text-warning"],
  approved: ["Approved", "bg-success-surface text-success"],
  rejected: ["Rejected", "bg-error-surface text-error"],
  changes_requested: ["Changes requested", "bg-warning-surface text-warning"],
} as const;
const NUMBER = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 6 });
const CELL = "px-[16px] py-[12px] text-[14px] leading-[20px] tnum";
const HEAD = "px-[16px] py-[10px] text-[12px] leading-[16px] font-bold uppercase text-text-secondary";

export function ApprovalStatus({ status }: { status: Approval["status"] }) {
  return <Badge className={STATUS[status][1]}>{STATUS[status][0]}</Badge>;
}

function recordHref(approval: ApprovalDetail): string {
  switch (approval.category) {
    case "inventory":
      if (approval.subtype !== "count") return `/inventory/store-stock?store=${approval.location_id ?? ""}`;
      return `/inventory/counts?store=${approval.location_id ?? ""}&count=${approval.id}`;
    case "warehouse":
      return `/warehouse/purchase-orders/${approval.id}?location_id=${approval.location_id ?? ""}`;
    case "recipe":
      return `/recipes/${approval.parent_id}/versions?version=${approval.id}`;
  }
}

export function ApprovalDrawer({ item, startApproval = false, onClose, onDecision }: {
  item: Approval;
  startApproval?: boolean;
  onClose: () => void;
  onDecision: (message: string) => void;
}) {
  const account = useAuthStore((state) => state.user?.id);
  const client = useQueryClient();
  const reasonId = React.useId();
  const [comment, setComment] = React.useState("");
  const [confirm, setConfirm] = React.useState<"approve" | "reject" | null>(startApproval ? "approve" : null);
  const attempt = React.useRef<{ action: "approve" | "reject"; requestId: string } | null>(null);
  const query = useQuery({
    queryKey: ["admin-inbox", account, "approval", item.category, item.id],
    queryFn: ({ signal }) => apiClient.get<ApprovalDetail>(approvalDetailPath(item.category, item.id), { signal }),
    retry: false,
  });
  const approval = query.data;
  const canReview = approval?.can_review && approval.status === "pending";
  const canReject = canReview && approval.can_reject !== false;
  const needsComment = item.category === "recipe" && confirm === "reject";
  const rejectLabel = item.category === "recipe" ? "Request changes" : "Reject";
  const reviewBlock = approval?.review_block === "own_inventory_request"
    ? "You submitted this request. Another authorized reviewer must approve it."
    : approval?.review_block === "permission"
      ? "Your role does not have approval permission for this request."
      : "This request is awaiting another authorized reviewer.";
  const approvalEffect = item.category === "inventory"
    ? "Approval posts these quantities to stock."
    : item.category === "warehouse"
      ? "Approval authorizes the purchase order for the next warehouse step."
      : "Approval records the sign-off. Publishing is a separate step.";
  const decision = useMutation({
    mutationFn: (action: "approve" | "reject") => {
      if (attempt.current?.action !== action) attempt.current = { action, requestId: crypto.randomUUID() };
      return submitApproval(item, action, attempt.current.requestId, comment);
    },
    onError: () => { void query.refetch(); },
    onSuccess: async (_, action) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["admin-inbox", account] }),
        client.invalidateQueries({ queryKey: [item.category === "recipe" ? "recipes" : item.category] }),
      ]);
      onDecision(action === "approve" ? "Approval recorded." : item.category === "recipe" ? "Changes requested." : "Request rejected.");
    },
  });

  return (
    <SlideOverDrawer
      open
      onClose={() => { if (!decision.isPending) onClose(); }}
      title={item.title}
      overline={APPROVAL_LABELS[item.category]}
      subtitle={item.context}
      widthClassName="max-w-[760px]"
      footer={(
        <div className="flex w-full min-w-0 flex-col gap-[10px]">
          {decision.error && <p role="alert" className="text-body-s text-error">{decision.error.message}</p>}
          {confirm && canReview && (confirm === "approve" || canReject) ? (
            <>
              <div>
                <p className="text-label">{confirm === "approve" ? "Confirm approval" : rejectLabel}</p>
                {confirm === "approve" && <p className="text-body-s text-text-secondary">{approvalEffect}</p>}
              </div>
              {approval.category === "recipe" && (
                <label className="flex flex-col gap-[6px] text-label">
                  {needsComment ? "What should change?" : "Review note (optional)"}
                  <textarea
                    value={comment}
                    maxLength={2000}
                    rows={2}
                    disabled={decision.isPending}
                    onChange={(event) => setComment(event.target.value)}
                    className="min-h-[64px] rounded-[12px] border border-border-strong p-[10px] text-body-s outline-none focus-visible:ring-2 focus-visible:ring-focus"
                  />
                </label>
              )}
              <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-[8px] sm:flex sm:justify-end">
                <Button size="compact" variant="workspace" disabled={decision.isPending} onClick={() => { setConfirm(null); decision.reset(); }}>Back</Button>
                <Button
                  size="compact"
                  variant={confirm === "reject" ? "destructive" : "default"}
                  disabled={decision.isPending || (needsComment && !comment.trim())}
                  onClick={() => decision.mutate(confirm)}
                >
                  {decision.isPending ? "Saving…" : confirm === "approve" ? "Confirm approval" : rejectLabel}
                </Button>
              </div>
            </>
          ) : (
            <>
              {approval?.status === "pending" && !canReview && <p id={reasonId} className="text-body-s text-text-secondary">{reviewBlock}</p>}
              <div className="flex flex-wrap items-center gap-[8px]">
                {approval && <Button asChild size="compact" variant="ghost"><Link href={recordHref(approval)}>Open original record</Link></Button>}
                {(approval?.status ?? item.status) === "pending" && (
                  <div className="ml-auto flex flex-wrap justify-end gap-[8px]">
                    {canReject && <Button size="compact" variant="workspace" onClick={() => setConfirm("reject")}>{rejectLabel}</Button>}
                    <Button
                      size="compact"
                      disabled={!canReview}
                      aria-describedby={approval && !canReview ? reasonId : undefined}
                      onClick={() => setConfirm("approve")}
                    >
                      Approve
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    >
      {!approval ? <ModuleQueryBody error={query.error} retry={query.refetch} label="Loading approval…" /> : (
        <>
          <div className="flex flex-wrap items-center gap-[12px]">
            <ApprovalStatus status={approval.status} />
            <span className="text-[12px] leading-[16px] text-text-secondary">
              Submitted {formatDateTime(approval.submitted_at)}{approval.submitted_by ? ` by ${approval.submitted_by}` : ""}
            </span>
          </div>
          {approval.decision_at && (
            <p className="text-body-s text-text-secondary">
              {approval.status === "pending" ? "Last review" : "Decision recorded"} {formatDateTime(approval.decision_at)}
              {approval.decision_by ? ` by ${approval.decision_by}` : ""}
            </p>
          )}
          <ApprovalFacts approval={approval} />
          <ApprovalLines approval={approval} />
          {!!approval.signoffs?.length && (
            <Card className="rounded-[16px] shadow-none">
              <h3 className="px-[16px] py-[12px] text-[16px] leading-[24px] font-extrabold">Recipe sign-offs</h3>
              <ul className="divide-y divide-border border-t border-border">
                {approval.signoffs.map((signoff) => (
                  <li key={signoff.id} className="flex items-start justify-between gap-[12px] px-[16px] py-[12px]">
                    <div>
                      <p className="text-label">{signoff.name} · {signoff.role}</p>
                      {signoff.at && <p className="text-caption text-text-secondary">{formatDateTime(signoff.at)}</p>}
                      {signoff.comment && <p className="mt-[4px] whitespace-pre-wrap text-body-s">{signoff.comment}</p>}
                    </div>
                    <Badge className="bg-background-subtle text-text-secondary">{signoff.status.replaceAll("_", " ").toLowerCase()}</Badge>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}
    </SlideOverDrawer>
  );
}

function ApprovalFacts({ approval }: { approval: ApprovalDetail }) {
  const facts = Object.entries(approval.facts).filter(([, value]) => value !== null && value !== "");
  if (!facts.length && !approval.note) return null;
  return (
    <Card className="flex flex-col gap-[16px] rounded-[16px] p-[16px] shadow-none">
      {facts.length > 0 && (
        <dl className="grid gap-x-[20px] gap-y-[12px] sm:grid-cols-2">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-caption text-text-secondary">{label}</dt>
              <dd className="break-words whitespace-pre-wrap text-body-s text-text">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {approval.note && (
        <div>
          <p className="text-caption text-text-secondary">Submitted note</p>
          <p className="break-words whitespace-pre-wrap text-body-s">{approval.note}</p>
        </div>
      )}
    </Card>
  );
}

function ApprovalLines({ approval }: { approval: ApprovalDetail }) {
  const headingId = React.useId();
  const inventory = approval.category === "inventory";
  const warehouse = approval.category === "warehouse";
  const formatter = new Intl.NumberFormat("en-IN", { style: "currency", currency: approval.currency ?? "INR" });
  const money = (minor: number) => formatter.format(minor / 100);
  return (
    <Card className="overflow-hidden rounded-[16px] shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-[8px] px-[16px] py-[12px]">
        <h3 id={headingId} className="text-[16px] leading-[24px] font-extrabold">
          {inventory ? "Stock lines" : warehouse ? "Purchase order lines" : "Recipe ingredients"}
        </h3>
        <span className="text-caption text-text-secondary">{approval.lines.length} {approval.lines.length === 1 ? "line" : "lines"}</span>
      </div>
      {!approval.lines.length ? <ModuleEmptyState compact title="No lines recorded" description="Open the original record for more information." /> : (
        <div
          role="region"
          aria-labelledby={headingId}
          tabIndex={0}
          className="max-w-full overflow-x-auto overscroll-x-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
        >
          <table className="w-full min-w-[500px] border-collapse">
            <thead className="border-y border-border bg-background-subtle">
              <tr>
                <th scope="col" className={cn(HEAD, "sticky left-0 z-10 w-[146px] border-r border-border bg-background-subtle text-left")}>Item</th>
                <th scope="col" className={cn(HEAD, "text-left")}>{approval.category === "recipe" ? "Size · unit" : "Unit"}</th>
                {inventory && <th scope="col" className={cn(HEAD, "text-right")}>Expected</th>}
                <th scope="col" className={cn(HEAD, "text-right")}>{approval.subtype === "count" ? "Counted" : approval.subtype === "adjust" ? "Adjustment" : "Quantity"}</th>
                {inventory && <th scope="col" className={cn(HEAD, "text-right")}>Variance</th>}
                {warehouse && <th scope="col" className={cn(HEAD, "text-right")}>Value incl. tax</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {approval.lines.map((line) => {
                const difference = approval.subtype === "adjust" ? line.quantity :
                  line.expected == null ? null : Number((line.quantity - line.expected).toFixed(6));
                return (
                  <tr key={line.id}>
                    <td className={cn(CELL, "sticky left-0 z-10 border-r border-border bg-surface font-bold break-words")}>{line.name}</td>
                    <td className={cn(CELL, "text-text-secondary")}>{line.variant ? `${line.variant} · ${line.unit}` : line.unit}</td>
                    {inventory && <td className={cn(CELL, "text-right")}>{line.expected == null ? "—" : NUMBER.format(line.expected)}</td>}
                    <td className={cn(CELL, "text-right font-bold")}>{NUMBER.format(line.quantity)}</td>
                    {inventory && <td className={cn(CELL, "text-right font-bold", difference !== null && difference < 0 && "text-error")}>{difference === null ? "—" : NUMBER.format(difference)}</td>}
                    {warehouse && <td className={cn(CELL, "text-right font-display font-extrabold")}>{money(line.totalMinor ?? 0)}</td>}
                  </tr>
                );
              })}
            </tbody>
            {warehouse && (
              <tfoot className="border-t border-border bg-background-subtle">
                <tr><th scope="row" colSpan={3} className={cn(CELL, "text-left")}>Order total</th>
                  <td className={cn(CELL, "text-right font-display font-extrabold")}>{money(approval.lines.reduce((total, line) => total + (line.totalMinor ?? 0), 0))}</td></tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </Card>
  );
}
