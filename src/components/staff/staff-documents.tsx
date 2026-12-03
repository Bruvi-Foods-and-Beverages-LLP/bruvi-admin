"use client";

import * as React from "react";
import { FileText } from "lucide-react";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  errorMessage,
  StaffManagementApi,
  type StaffDocType,
  type StaffDocument,
} from "@/lib/api/staff-management";
import { cn } from "@/lib/utils/cn";

const ID_TYPES: Record<string, string> = {
  aadhaar: "Aadhaar",
  passport: "Passport",
  driving_licence: "Driving licence",
};

const STATUS: Record<StaffDocument["status"], { label: string; tone: string }> = {
  pending: { label: "Not added", tone: "bg-background-subtle text-text-secondary" },
  waiting: { label: "Submitted", tone: "bg-warning-surface text-warning" },
  skipped: { label: "Not added", tone: "bg-background-subtle text-text-secondary" },
  verified: { label: "Verified", tone: "bg-success-surface text-success" },
  rejected: { label: "Rejected", tone: "bg-error-surface text-error" },
};

const REVIEWABLE: ReadonlySet<string> = new Set(["id_proof", "pan", "uan", "bank"]);

function dayMonth(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

/**
 * A staff member's documents for HR: status, the eye to see the full number (each look is
 * recorded; bank details are Finance only), Verify / Reject for what is waiting, and the bank
 * account, which HR adds here.
 */
export function StaffDocuments({
  userId,
  documents,
  onChanged,
  onToast,
}: {
  userId: string;
  documents: StaffDocument[];
  onChanged: () => void;
  onToast: (text: string, error?: boolean) => void;
}) {
  const hasBank = documents.some((d) => d.docType === "bank");
  const [addingBank, setAddingBank] = React.useState(false);

  return (
    <div className="space-y-3">
      {documents.map((d) => (
        <DocumentRow key={d.id} userId={userId} doc={d} onChanged={onChanged} onToast={onToast} />
      ))}
      {addingBank ? (
        <BankForm
          userId={userId}
          onCancel={() => setAddingBank(false)}
          onSaved={() => {
            setAddingBank(false);
            onToast("Bank details saved");
            onChanged();
          }}
          onToast={onToast}
        />
      ) : (
        <button
          type="button"
          onClick={() => setAddingBank(true)}
          className="cursor-pointer text-label-semi text-primary hover:underline"
        >
          {hasBank ? "Replace bank details" : "Add bank details"}
        </button>
      )}
    </div>
  );
}

function DocumentRow({
  userId,
  doc,
  onChanged,
  onToast,
}: {
  userId: string;
  doc: StaffDocument;
  onChanged: () => void;
  onToast: (text: string, error?: boolean) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const type = doc.docType && REVIEWABLE.has(doc.docType) ? (doc.docType as StaffDocType) : null;
  const status = STATUS[doc.status] ?? STATUS.pending;
  const canView = Boolean(type && (doc.hasFile || doc.hasNumber));

  const detail = [
    doc.idType ? ID_TYPES[doc.idType] : null,
    doc.maskedValue,
    doc.status === "verified" && doc.verifiedBy
      ? `verified by ${doc.verifiedBy}${doc.verifiedAt ? ` ${dayMonth(doc.verifiedAt)}` : ""}`
      : null,
    doc.status === "rejected" && doc.rejectReason ? `rejected: ${doc.rejectReason}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-start gap-2.5">
        <FileText className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-label-semi text-text">
            {doc.title}
            <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", status.tone)}>{status.label}</span>
          </p>
          <p className="text-caption text-text-muted tnum">{detail || "—"}</p>
        </div>
      </div>
      {canView && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="shrink-0 cursor-pointer text-label-semi text-primary hover:underline"
        >
          View
        </button>
      )}
      {open && type && (
        <DocumentModal
          userId={userId}
          type={type}
          doc={doc}
          onClose={() => setOpen(false)}
          onReviewed={(text) => {
            setOpen(false);
            onToast(text);
            onChanged();
          }}
          onToast={onToast}
        />
      )}
    </div>
  );
}

/**
 * One document in full: the photo or PDF (fetched through the backend, never a public link),
 * the number behind the eye, and Verify / Reject while it waits for review. Every look is
 * recorded by the backend.
 */
function DocumentModal({
  userId,
  type,
  doc,
  onClose,
  onReviewed,
  onToast,
}: {
  userId: string;
  type: StaffDocType;
  doc: StaffDocument;
  onClose: () => void;
  onReviewed: (text: string) => void;
  onToast: (text: string, error?: boolean) => void;
}) {
  const [file, setFile] = React.useState<{ url: string; pdf: boolean } | null>(null);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [number, setNumber] = React.useState<string | null>(null);
  const [shown, setShown] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [rejecting, setRejecting] = React.useState(false);
  const [reason, setReason] = React.useState("");
  const status = STATUS[doc.status] ?? STATUS.pending;
  const waiting = doc.status === "waiting";

  React.useEffect(() => {
    if (!doc.hasFile) return;
    let objectUrl: string | null = null;
    let live = true;
    StaffManagementApi.documentFile(userId, type)
      .then((blob) => {
        if (!live) return;
        objectUrl = URL.createObjectURL(blob);
        setFile({ url: objectUrl, pdf: blob.type === "application/pdf" || doc.fileMimeType === "application/pdf" });
      })
      .catch((error) => live && setFileError(errorMessage(error, "Could not open the file.")));
    return () => {
      live = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [userId, type, doc.hasFile, doc.fileMimeType]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const toggleNumber = async () => {
    if (shown) return setShown(false);
    if (number) return setShown(true);
    setBusy(true);
    try {
      const res = await StaffManagementApi.revealDocument(userId, type);
      setNumber(res.value);
      setShown(true);
    } catch (error) {
      onToast(errorMessage(error, "Could not show this number."), true);
    } finally {
      setBusy(false);
    }
  };

  const review = async (decision: "verified" | "rejected") => {
    setBusy(true);
    try {
      await StaffManagementApi.reviewDocument(userId, type, decision, decision === "rejected" ? reason.trim() : undefined);
      onReviewed(decision === "verified" ? `${doc.title} verified` : `${doc.title} sent back`);
    } catch (error) {
      onToast(errorMessage(error, "Could not save the review."), true);
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-inverse/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={doc.title}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <Card variant="modal" className="flex max-h-[90vh] w-full max-w-[560px] flex-col gap-4 overflow-y-auto rounded-[24px] p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-heading-s text-text">
              {doc.title}
              <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", status.tone)}>{status.label}</span>
            </h2>
            <p className="text-caption text-text-muted">
              {[doc.idType ? ID_TYPES[doc.idType] : null, doc.submittedAt ? `submitted ${dayMonth(doc.submittedAt)}` : null]
                .filter(Boolean)
                .join(" · ") || "From the staff app"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] text-text-muted hover:bg-background-subtle"
          >
            <BruviIcon name="close" size="inline" />
          </button>
        </div>

        {doc.hasFile && (
          <div className="flex min-h-[160px] items-center justify-center overflow-hidden rounded-[12px] border border-border bg-background-subtle">
            {fileError ? (
              <p className="p-6 text-body-s text-error">{fileError}</p>
            ) : !file ? (
              <Skeleton className="h-[220px] w-full" />
            ) : file.pdf ? (
              <iframe src={file.url} title={`${doc.title} PDF`} className="h-[420px] w-full" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={file.url} alt={`${doc.title} photo`} className="max-h-[420px] w-auto object-contain" />
            )}
          </div>
        )}

        {doc.hasNumber && (
          <div className="flex items-center justify-between gap-3 rounded-[12px] border border-border p-3">
            <div className="min-w-0">
              <p className="text-caption text-text-muted">Number</p>
              <p className="text-label-semi text-text tnum">{shown && number ? number : doc.maskedValue ?? "—"}</p>
            </div>
            <button
              type="button"
              onClick={() => void toggleNumber()}
              disabled={busy}
              aria-label={shown ? "Hide the number" : "Show the full number"}
              aria-pressed={shown}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-text-muted hover:bg-background-subtle hover:text-text disabled:cursor-wait disabled:opacity-60"
            >
              <BruviIcon name={shown ? "eye-off" : "eye"} size={16} />
            </button>
          </div>
        )}

        {doc.status === "rejected" && doc.rejectReason && (
          <p className="text-body-s text-error">Sent back: {doc.rejectReason}</p>
        )}

        {waiting &&
          (rejecting ? (
            <form
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void review("rejected");
              }}
            >
              <Input
                value={reason}
                maxLength={255}
                autoFocus
                onChange={(e) => setReason(e.target.value)}
                placeholder="What should they fix? They see this in the app."
                aria-label={`Why ${doc.title} is rejected`}
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="workspace" size="compact" onClick={() => setRejecting(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="default" size="compact" disabled={busy || reason.trim().length < 3}>
                  Send back
                </Button>
              </div>
            </form>
          ) : (
            <div className="flex justify-end gap-2">
              <Button type="button" variant="workspace" disabled={busy} onClick={() => setRejecting(true)}>
                Reject
              </Button>
              <Button type="button" variant="default" disabled={busy} onClick={() => void review("verified")}>
                Verify
              </Button>
            </div>
          ))}
      </Card>
    </div>
  );
}

function BankForm({
  userId,
  onCancel,
  onSaved,
  onToast,
}: {
  userId: string;
  onCancel: () => void;
  onSaved: () => void;
  onToast: (text: string, error?: boolean) => void;
}) {
  const [holder, setHolder] = React.useState("");
  const [account, setAccount] = React.useState("");
  const [ifsc, setIfsc] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const valid =
    holder.trim().length >= 2 && /^\d{9,18}$/.test(account.trim()) && /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc.trim());

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setSaving(true);
    try {
      await StaffManagementApi.setBank(userId, {
        accountHolder: holder.trim(),
        accountNumber: account.trim(),
        ifsc: ifsc.trim(),
      });
      onSaved();
    } catch (error) {
      onToast(errorMessage(error, "Could not save the bank details."), true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void save(e)} className="flex flex-col gap-2 rounded-[12px] border border-border p-3">
      <p className="text-label-semi text-text">Bank account</p>
      <p className="text-caption text-text-muted">Saved encrypted. HQ sees the last 4 digits; only Finance sees the full number.</p>
      <Input value={holder} onChange={(e) => setHolder(e.target.value)} placeholder="Account holder name" aria-label="Account holder name" maxLength={120} />
      <Input
        value={account}
        onChange={(e) => setAccount(e.target.value.replace(/\D/g, ""))}
        placeholder="Account number"
        aria-label="Account number"
        inputMode="numeric"
        maxLength={18}
        autoComplete="off"
      />
      <Input
        value={ifsc}
        onChange={(e) => setIfsc(e.target.value.toUpperCase())}
        placeholder="IFSC, e.g. HDFC0001234"
        aria-label="IFSC"
        maxLength={11}
        autoComplete="off"
      />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="workspace" size="compact" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="default" size="compact" disabled={saving || !valid}>
          {saving ? "Saving…" : "Save bank details"}
        </Button>
      </div>
    </form>
  );
}
