"use client";

import * as React from "react";
import { CheckCircle2, Eye, FileText, Loader2, X } from "lucide-react";
import { BruviIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { FormCard } from "@/components/ui/form-card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  errorMessage,
  StaffManagementApi,
  type StaffDocType,
  type StaffDocument,
} from "@/lib/api/staff-management";
import { cn } from "@/lib/utils/cn";
import type { HireValidation } from "@/lib/api/staff-onboarding";
import { appliesToRole, firstNameOf, monthName, rupees, type StepProps } from "./types";

interface StepDocumentsPayProps extends StepProps {
  validation: HireValidation | null;
}

const ID_TYPES: Record<string, string> = {
  aadhaar: "Aadhaar",
  passport: "Passport",
  driving_licence: "Driving licence",
};

const DOC_STATUS: Record<StaffDocument["status"], { label: string; tone: string }> = {
  pending: { label: "Not added", tone: "bg-background-subtle text-text-secondary" },
  waiting: { label: "Submitted", tone: "bg-warning-surface text-warning" },
  skipped: { label: "Not added", tone: "bg-background-subtle text-text-secondary" },
  verified: { label: "Verified", tone: "bg-success-surface text-success" },
  rejected: { label: "Rejected", tone: "bg-error-surface text-error" },
};

const REVIEWABLE: ReadonlySet<string> = new Set(["id_proof", "pan", "uan", "bank"]);

const STAFF_APP_DOCS: Array<{ docType: StaffDocType; title: string }> = [
  { docType: "id_proof", title: "ID proof" },
  { docType: "pan", title: "PAN" },
  { docType: "bank", title: "Bank account" },
  { docType: "uan", title: "UAN (PF)" },
];

function mergeStaffAppDocuments(docs: StaffDocument[]): StaffDocument[] {
  const byType = new Map<string, StaffDocument>();
  const extras: StaffDocument[] = [];
  for (const d of docs) {
    if (d.docType && !byType.has(d.docType)) {
      byType.set(d.docType, d);
    } else if (!d.docType) {
      extras.push(d);
    }
  }
  const canonical: StaffDocument[] = STAFF_APP_DOCS.map((def) => {
    const existing = byType.get(def.docType);
    if (existing) return existing;
    return {
      id: `placeholder-${def.docType}`,
      docType: def.docType,
      title: def.title,
      fileCount: 0,
      maskedValue: null,
      status: "pending",
      idType: null,
      hasNumber: false,
      hasFile: false,
      fileMimeType: null,
      submittedAt: null,
      rejectReason: null,
      verifiedBy: null,
      verifiedAt: null,
      updatedAt: null,
    };
  });
  return [...canonical, ...extras];
}

function dayMonth(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function StepDocumentsPay({ hire, options, context, errors, validation, onChange }: StepDocumentsPayProps) {
  const firstName = firstNameOf(hire);
  const documents = options.documentTypes.filter((d) => appliesToRole(d.requiredForRoleIds, hire.roleId));
  const payroll = validation?.derived.payroll;
  const gross = validation?.derived.monthlyGrossPaise ?? null;
  const pt = context?.payroll.professionalTax ?? null;
  const firstPayroll = monthName(hire.firstDay);

  const [staffDocs, setStaffDocs] = React.useState<StaffDocument[] | null>(null);
  const [loadingDocs, setLoadingDocs] = React.useState(false);
  const [selectedDoc, setSelectedDoc] = React.useState<StaffDocument | null>(null);
  const [toast, setToast] = React.useState<{ text: string; error?: boolean } | null>(null);

  const showToast = (text: string, error?: boolean) => {
    setToast({ text, error });
    setTimeout(() => setToast(null), 3200);
  };

  const loadStaffDocs = React.useCallback(async () => {
    if (!hire.userId) return;
    setLoadingDocs(true);
    try {
      const profile = await StaffManagementApi.getProfile(hire.userId);
      setStaffDocs(profile.documents ?? []);
    } catch {
      setStaffDocs([]);
    } finally {
      setLoadingDocs(false);
    }
  }, [hire.userId]);

  React.useEffect(() => {
    void loadStaffDocs();
  }, [loadStaffDocs]);

  const toggleOwner = (code: string, current: "STAFF" | "HQ") => {
    onChange({ documentOwners: { [code]: current === "STAFF" ? "HQ" : "STAFF" } }, { immediate: true });
  };

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
      {/* Left Column */}
      <FormCard
        title="Documents"
        description={
          hire.userId
            ? `Click any document to inspect what ${firstName === "they" ? "they" : firstName} uploaded and approve or reject it`
            : `${firstName === "they" ? "They add" : `${firstName} adds`} most of these in the staff app, before the first day`
        }
      >
        {toast && (
          <div
            className={cn(
              "mb-4 rounded-[10px] px-3.5 py-2.5 text-[12px] font-medium",
              toast.error ? "bg-error-surface text-error" : "bg-success-surface text-success",
            )}
          >
            {toast.text}
          </div>
        )}

        {hire.userId ? (
          loadingDocs && !staffDocs ? (
            <div className="space-y-2.5 py-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-[10px]" />
              ))}
            </div>
          ) : (
            <div className="-mx-6 overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse">
                <thead>
                  <tr className="border-y border-border bg-background-subtle text-left">
                    <th className="px-6 py-2.5 text-overline uppercase text-text-muted">DOCUMENT</th>
                    <th className="px-4 py-2.5 text-overline uppercase text-text-muted">DETAILS</th>
                    <th className="px-4 py-2.5 text-overline uppercase text-text-muted">STATUS</th>
                    <th className="px-6 py-2.5 text-right text-overline uppercase text-text-muted">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(staffDocs ? mergeStaffAppDocuments(staffDocs) : []).map((doc) => {
                    const status = DOC_STATUS[doc.status] ?? DOC_STATUS.pending;
                    const detail = [
                      doc.idType ? ID_TYPES[doc.idType] : null,
                      doc.maskedValue,
                      doc.status === "verified" && doc.verifiedBy
                        ? `verified by ${doc.verifiedBy}${doc.verifiedAt ? ` · ${dayMonth(doc.verifiedAt)}` : ""}`
                        : null,
                      doc.status === "rejected" && doc.rejectReason ? doc.rejectReason : null,
                    ]
                      .filter(Boolean)
                      .join(" · ");
                    const isBank = doc.docType === "bank";
                    const canOpen = Boolean(
                      (doc.docType && REVIEWABLE.has(doc.docType) && (doc.hasFile || doc.hasNumber)) || isBank,
                    );

                    return (
                      <tr
                        key={doc.id}
                        onClick={() => canOpen && setSelectedDoc(doc)}
                        className={cn(
                          "align-middle transition-colors",
                          canOpen ? "cursor-pointer hover:bg-background-subtle" : "",
                        )}
                      >
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <FileText className="h-4 w-4 shrink-0 text-text-muted" />
                            <span className="text-label-semi text-text">{doc.title}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-caption text-text-secondary tnum">
                          {detail || (isBank ? "Added by HQ" : "Awaiting upload in staff app")}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold", status.tone)}>
                            {status.label}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          {canOpen ? (
                            <span className="text-label-semi text-primary">
                              {doc.status === "waiting"
                                ? "Review"
                                : isBank && doc.status === "pending"
                                  ? "Add details"
                                  : "View"}
                            </span>
                          ) : (
                            <span className="text-caption text-text-muted">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : (
          <div className="-mx-6 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse">
              <thead>
                <tr className="border-y border-border bg-background-subtle text-left">
                  <th className="px-6 py-2.5 text-overline uppercase text-text-muted">DOCUMENT</th>
                  <th className="px-4 py-2.5 text-overline uppercase text-text-muted">NEEDED FOR</th>
                  <th className="px-6 py-2.5 text-overline uppercase text-text-muted">WHO</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {documents.map((doc) => {
                  const owner = hire.documentOwners[doc.code] ?? doc.defaultOwner;
                  const isStaff = owner === "STAFF";
                  const error = errors[`documentOwners.${doc.code}`];
                  return (
                    <tr key={doc.code} className="align-middle">
                      <td className="px-6 py-3.5">
                        <p className="text-label-semi text-text">
                          {doc.name}
                          {doc.isOptional && <span className="ml-1.5 text-caption text-text-muted">Optional</span>}
                        </p>
                        <p className="mt-0.5 text-caption text-text-secondary">{doc.subtitle}</p>
                      </td>
                      <td className="px-4 py-3.5 text-body-s text-text-secondary">{doc.neededFor}</td>
                      <td className="px-6 py-3.5">
                        <button
                          type="button"
                          onClick={() => toggleOwner(doc.code, owner)}
                          title="Switch who provides this document"
                          className={cn(
                            "inline-flex items-center rounded-[12px] px-3 py-1 text-caption-bold transition-opacity hover:opacity-85",
                            isStaff ? "bg-info-surface text-info" : "bg-background-subtle text-text-secondary",
                          )}
                        >
                          {isStaff ? "Added in the staff app" : "HQ adds it"}
                        </button>
                        {error && <p className="mt-1 text-caption text-error">{error}</p>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </FormCard>

      {/* Right Column */}
      <div className="space-y-4">
        <FormCard title="Payroll">
          <div className="space-y-3">
            <Row label="Monthly gross" value={gross === null ? "Set pay in step 2" : rupees(gross)} />
            <Row
              label="PF"
              value={
                payroll?.pfEnrolled
                  ? `Yes · ${Math.round(payroll.pfEmployeeRate * 100)}% + ${Math.round(payroll.pfEmployerRate * 100)}%`
                  : "—"
              }
            />
            <Row
              label="ESIC"
              value={
                payroll?.esicApplies == null
                  ? "Set pay in step 2"
                  : payroll.esicApplies
                    ? `Yes · up to ${rupees(options.payroll.esicGrossCeilingPaise)}`
                    : `No · over ${rupees(options.payroll.esicGrossCeilingPaise)}`
              }
            />
            <Row
              label="Professional tax"
              value={!pt ? (context ? "Not set for this state" : "Choose a home store") : pt.applies ? pt.state : `None in ${pt.state}`}
            />
            <Row label="First salary" value={firstPayroll ? `With ${firstPayroll} payroll` : "Set the first day"} />
          </div>
        </FormCard>

        <div className="flex items-start gap-3 rounded-[16px] border border-info/20 bg-info-surface p-4">
          <Eye className="mt-0.5 h-4 w-4 shrink-0 text-info" />
          <div>
            <p className="text-label-semi text-text">ID numbers are hidden after checking</p>
            <p className="mt-0.5 text-caption text-text-secondary">
              HQ sees only the last 4 digits. Only Finance can see bank details.
            </p>
          </div>
        </div>
      </div>

      {/* Classic right-side sidebar drawer for Document Inspection & Approval */}
      {selectedDoc && hire.userId && (
        <DocumentReviewSidebar
          userId={hire.userId}
          doc={selectedDoc}
          onClose={() => setSelectedDoc(null)}
          onChanged={(msg) => {
            setSelectedDoc(null);
            showToast(msg);
            void loadStaffDocs();
          }}
          onError={(msg) => showToast(msg, true)}
        />
      )}
    </div>
  );
}

function DocumentReviewSidebar({
  userId,
  doc,
  onClose,
  onChanged,
  onError,
}: {
  userId: string;
  doc: StaffDocument;
  onClose: () => void;
  onChanged: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const type = (doc.docType && REVIEWABLE.has(doc.docType) ? doc.docType : null) as StaffDocType | null;
  const status = DOC_STATUS[doc.status] ?? DOC_STATUS.pending;
  const waiting = doc.status === "waiting";
  const isBank = doc.docType === "bank";

  const [file, setFile] = React.useState<{ url: string; pdf: boolean } | null>(null);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [number, setNumber] = React.useState<string | null>(null);
  const [shown, setShown] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [rejecting, setRejecting] = React.useState(false);
  const [reason, setReason] = React.useState("");

  // Bank form state
  const [holder, setHolder] = React.useState("");
  const [account, setAccount] = React.useState("");
  const [ifsc, setIfsc] = React.useState("");
  const bankValid =
    holder.trim().length >= 2 && /^\d{9,18}$/.test(account.trim()) && /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc.trim());

  React.useEffect(() => {
    if (!type || !doc.hasFile) return;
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
    if (!type) return;
    if (shown) return setShown(false);
    if (number) return setShown(true);
    setBusy(true);
    try {
      const res = await StaffManagementApi.revealDocument(userId, type);
      setNumber(res.value);
      setShown(true);
    } catch (error) {
      onError(errorMessage(error, "Could not reveal this number."));
    } finally {
      setBusy(false);
    }
  };

  const review = async (decision: "verified" | "rejected") => {
    if (!type) return;
    setBusy(true);
    try {
      await StaffManagementApi.reviewDocument(
        userId,
        type,
        decision,
        decision === "rejected" ? reason.trim() : undefined,
      );
      onChanged(decision === "verified" ? `${doc.title} approved & verified` : `${doc.title} sent back`);
    } catch (error) {
      onError(errorMessage(error, "Could not save the review."));
      setBusy(false);
    }
  };

  const saveBank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankValid) return;
    setBusy(true);
    try {
      await StaffManagementApi.setBank(userId, {
        accountHolder: holder.trim(),
        accountNumber: account.trim(),
        ifsc: ifsc.trim(),
      });
      onChanged("Bank details saved & verified");
    } catch (error) {
      onError(errorMessage(error, "Could not save bank details."));
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#0F2340]/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={doc.title}
        className="relative z-10 flex h-full w-full max-w-[460px] flex-col bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border px-6 pt-6 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-[18px] font-extrabold text-text">{doc.title}</h2>
              <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-bold", status.tone)}>
                {status.label}
              </span>
            </div>
            <p className="mt-0.5 text-[12px] text-text-muted">
              {[doc.idType ? ID_TYPES[doc.idType] : null, doc.submittedAt ? `Submitted ${dayMonth(doc.submittedAt)}` : null]
                .filter(Boolean)
                .join(" · ") || (isBank ? "Added by HQ" : "Uploaded in the staff app")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close document drawer"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-text-secondary hover:bg-background-subtle hover:text-text cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {doc.hasFile && (
            <div className="flex min-h-[180px] items-center justify-center overflow-hidden rounded-[12px] border border-border bg-background-subtle">
              {fileError ? (
                <p className="p-6 text-[13px] text-error">{fileError}</p>
              ) : !file ? (
                <Skeleton className="h-[240px] w-full" />
              ) : file.pdf ? (
                <iframe src={file.url} title={`${doc.title} PDF`} className="h-[400px] w-full" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={file.url} alt={`${doc.title} upload`} className="max-h-[400px] w-auto object-contain" />
              )}
            </div>
          )}

          {doc.hasNumber && (
            <div className="flex items-center justify-between gap-3 rounded-[12px] border border-border p-3.5">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">Document number</p>
                <p className="mt-0.5 text-[14px] font-bold text-text tnum">
                  {shown && number ? number : doc.maskedValue ?? "—"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void toggleNumber()}
                disabled={busy}
                aria-label={shown ? "Hide number" : "Show full number"}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-text-muted hover:bg-background-subtle hover:text-text cursor-pointer"
              >
                <BruviIcon name={shown ? "eye-off" : "eye"} size={16} />
              </button>
            </div>
          )}

          {doc.status === "verified" && doc.verifiedBy && (
            <div className="flex items-center gap-2 rounded-[12px] bg-success-surface px-3.5 py-2.5 text-[12px] font-medium text-success">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Verified by {doc.verifiedBy}
                {doc.verifiedAt ? ` on ${dayMonth(doc.verifiedAt)}` : ""}
              </span>
            </div>
          )}

          {doc.status === "rejected" && doc.rejectReason && (
            <div className="rounded-[12px] bg-error-surface px-3.5 py-2.5 text-[12px] text-error">
              Sent back: {doc.rejectReason}
            </div>
          )}

          {isBank && (
            <form id="bank-details-form" onSubmit={(e) => void saveBank(e)} className="space-y-3 rounded-[12px] border border-border p-4">
              <p className="text-[13px] font-bold text-text">
                {doc.hasNumber ? "Replace bank details" : "Add bank details"}
              </p>
              <p className="text-[12px] text-text-muted">
                Saved encrypted. HQ sees only the last 4 digits.
              </p>
              <Input
                value={holder}
                onChange={(e) => setHolder(e.target.value)}
                placeholder="Account holder name"
                maxLength={120}
              />
              <Input
                value={account}
                onChange={(e) => setAccount(e.target.value.replace(/\D/g, ""))}
                placeholder="Account number"
                inputMode="numeric"
                maxLength={18}
              />
              <Input
                value={ifsc}
                onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                placeholder="IFSC, e.g. HDFC0001234"
                maxLength={11}
              />
            </form>
          )}

          {waiting && rejecting && (
            <div className="space-y-2 rounded-[12px] border border-border p-3.5">
              <label className="block text-[12px] font-bold text-text">Reason for rejection</label>
              <Input
                value={reason}
                maxLength={255}
                autoFocus
                onChange={(e) => setReason(e.target.value)}
                placeholder="What should they fix? They see this in the app."
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3 border-t border-border px-6 py-4 bg-white">
          {waiting ? (
            rejecting ? (
              <>
                <Button type="button" variant="workspace" className="flex-1" onClick={() => setRejecting(false)} disabled={busy}>
                  Back
                </Button>
                <Button
                  type="button"
                  variant="default"
                  className="flex-1"
                  disabled={busy || reason.trim().length < 3}
                  onClick={() => void review("rejected")}
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send back"}
                </Button>
              </>
            ) : (
              <>
                <Button type="button" variant="workspace" className="flex-1" onClick={() => setRejecting(true)} disabled={busy}>
                  Reject
                </Button>
                <Button type="button" variant="default" className="flex-1 gap-1.5" onClick={() => void review("verified")} disabled={busy}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  <span>Approve</span>
                </Button>
              </>
            )
          ) : isBank ? (
            <>
              <Button type="button" variant="workspace" className="flex-1" onClick={onClose} disabled={busy}>
                Close
              </Button>
              <Button
                type="submit"
                form="bank-details-form"
                variant="default"
                className="flex-1"
                disabled={busy || !bankValid}
              >
                {busy ? "Saving…" : "Save bank details"}
              </Button>
            </>
          ) : (
            <Button type="button" variant="workspace" className="w-full" onClick={onClose}>
              Close
            </Button>
          )}
        </div>
      </aside>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-body-s">
      <span className="text-text-secondary">{label}</span>
      <span className="text-right text-label-semi text-text tnum">{value}</span>
    </div>
  );
}
