"use client";

import * as React from "react";
import { Bell, CalendarCheck, FileCheck2, Loader2, Plus, Users, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StaffTabBar } from "@/components/staff/staff-header-and-tabs";
import { EditCertificationDrawer } from "@/components/staff/training/edit-certification-drawer";
import { AssignTrainingDrawer } from "@/components/staff/training/assign-training-drawer";
import { useTrainingEvents } from "@/hooks/use-staff-events";
import {
  StaffTrainingApi,
  errorText,
  type ExpiringRow,
  type ExpiryAction,
  type TrainingDashboardData,
} from "@/lib/api/staff-training";
import { cn } from "@/lib/utils/cn";

const EXPIRY_BADGE: Record<ExpiryAction, { label: string; className: string } | null> = {
  BLOCK_SHIFTS: { label: "Blocks shifts", className: "bg-error-surface text-error" },
  WARN_ONLY: { label: "Warns", className: "bg-warning-surface text-warning" },
  NONE: null,
};

const TONE_STYLE: Record<ExpiringRow["tone"], string> = {
  ERROR: "bg-error-surface text-error",
  SUCCESS: "bg-success-surface text-success",
  WARNING: "bg-warning-surface text-warning",
};

export function TrainingDirectoryView() {
  const [data, setData] = React.useState<TrainingDashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [certDrawerOpen, setCertDrawerOpen] = React.useState(false);
  const [editingCode, setEditingCode] = React.useState<string | null>(null);
  const [assignDrawerOpen, setAssignDrawerOpen] = React.useState(false);
  const [acting, setActing] = React.useState<ExpiringRow | null>(null);
  const [toast, setToast] = React.useState<string | null>(null);
  const toastTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3600);
  };

  const load = React.useCallback(async () => {
    try {
      setData(await StaffTrainingApi.getDashboard());
      setLoadError(null);
    } catch (err) {
      setLoadError(errorText(err, "Could not load training."));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  // Someone finished a course, a manager booked one, HQ changed the catalog: refresh.
  useTrainingEvents(
    React.useCallback(() => {
      void load();
    }, [load]),
  );

  const kpis = data?.kpis;
  const headline = kpis?.headline;

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-10">
      <div className="w-full flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="font-sans text-[11px] leading-4 font-semibold tracking-[0.06em] uppercase text-text-muted">
            STAFF · CERTIFICATIONS AND COURSES{data && data.scopeLabel !== "All stores" ? ` · ${data.scopeLabel}` : ""}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-display-s font-display font-black text-text tracking-[-0.96px]">Training</h1>
            {kpis && kpis.expiring.count > 0 && (
              <span className="inline-flex items-center rounded-full bg-warning-surface px-3 py-1 text-[12px] font-bold text-warning">
                {kpis.expiring.count} expire in 30 days
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-stretch sm:self-auto justify-end">
          {data?.canAssign && (
            <Button type="button" variant="workspace" size="compact" onClick={() => setAssignDrawerOpen(true)} className="gap-1.5" disabled={!data.modules.length}>
              <Users className="h-4 w-4 text-text-muted" />
              <span>Assign training</span>
            </Button>
          )}
          {data?.canEdit && (
            <Button
              type="button"
              variant="default"
              size="compact"
              onClick={() => {
                setEditingCode(null);
                setCertDrawerOpen(true);
              }}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>Add certification</span>
            </Button>
          )}
        </div>
      </div>

      <StaffTabBar active="training" />

      {toast && (
        <div className="rounded-[12px] bg-gray-900 text-white px-4 py-2.5 text-[13px] font-medium flex items-center justify-between" role="status">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="cursor-pointer" aria-label="Dismiss">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {loadError && (
        <div className="rounded-[12px] bg-error-surface px-4 py-3 text-[13px] text-error flex items-center justify-between">
          <span>{loadError}</span>
          <Button type="button" variant="workspace" size="compact" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi
          label={headline ? `${headline.name} valid` : "Certificates valid"}
          value={loading ? "—" : headline ? `${headline.valid}/${headline.required}` : "—"}
          detail={headline?.detail ?? "Nothing needed yet"}
        />
        <div className="rounded-[16px] border border-warning/20 bg-[#FEF5E7] p-5 flex flex-col justify-between gap-2">
          <span className="font-sans text-[12px] font-semibold text-text-secondary">Expire in 30 days</span>
          <span className="text-price-l font-display font-extrabold text-text tnum">{loading ? "—" : kpis?.expiring.count ?? 0}</span>
          <span className="font-sans text-[12px] text-text-secondary">{kpis?.expiring.detail ?? "—"}</span>
        </div>
        <Kpi label="Blocked from shifts" value={loading ? "—" : String(kpis?.blocked.count ?? 0)} detail={kpis?.blocked.detail ?? "—"} />
        <Kpi
          label="Courses this month"
          value={loading ? "—" : kpis ? `${kpis.courses.done}/${kpis.courses.total}` : "—"}
          detail={kpis?.courses.detail ?? "—"}
        />
      </div>

      <Card className="rounded-[16px] border border-border bg-white shadow-2xs overflow-hidden">
        <div className="px-6 py-4 border-b border-border">
          <h2 className="font-display text-[17px] font-extrabold text-text">Certifications and courses</h2>
        </div>
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-white text-[11px] font-bold uppercase tracking-[0.06em] text-text-muted">
                <th className="py-3 pl-6 pr-3">Name</th>
                <th className="py-3 px-3">Kind</th>
                <th className="py-3 px-3">Valid for</th>
                <th className="py-3 px-3">Needed by</th>
                <th className="py-3 px-3">When it expires</th>
                <th className="py-3 pl-3 pr-6 text-right">Holding it</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={6} className="py-3.5 px-6">
                      <Skeleton className="h-10 w-full rounded-[8px]" />
                    </td>
                  </tr>
                ))
              ) : !data?.modules.length ? (
                <tr>
                  <td colSpan={6} className="py-8 px-6 text-center text-[13px] text-text-muted">
                    No certifications or courses yet.
                  </td>
                </tr>
              ) : (
                data.modules.map((m) => {
                  const expiryBadge = m.validMonths ? EXPIRY_BADGE[m.expiryAction] : null;
                  const s = m.stats;
                  return (
                    <tr
                      key={m.code}
                      onClick={() => {
                        setEditingCode(m.code);
                        setCertDrawerOpen(true);
                      }}
                      className="bg-white hover:bg-background-subtle transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 pl-6 pr-3">
                        <p className="text-[13px] font-bold text-text">{m.name}</p>
                        <p className="text-[11px] text-text-muted">{m.subtitle || m.meta}</p>
                      </td>
                      <td className="py-3.5 px-3 text-[13px] text-text-secondary">{m.kindLabel}</td>
                      <td className="py-3.5 px-3 text-[13px] text-text-secondary tnum">{m.validForLabel}</td>
                      <td className="py-3.5 px-3 text-[13px] text-text-secondary">
                        {m.neededByLabel}
                        {m.optionalForLabel && m.neededByLabel !== "Optional only" && (
                          <span className="block text-[11px] text-text-muted">Optional: {m.optionalForLabel}</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        {expiryBadge ? (
                          <Badge className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-bold border-0", expiryBadge.className)}>{expiryBadge.label}</Badge>
                        ) : (
                          <span className="text-[13px] text-text-muted">—</span>
                        )}
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right">
                        <span className="text-[13px] font-bold text-text tnum">
                          {s.requiredPeople ? `${s.requiredDone}/${s.requiredPeople}` : s.holding}
                        </span>
                        {s.overdue > 0 && <span className="block text-[11px] font-semibold text-error tnum">{s.overdue} overdue</span>}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="rounded-[16px] border border-border bg-white shadow-2xs overflow-hidden">
        <div className="px-6 py-4 border-b border-border">
          <h2 className="font-display text-[17px] font-extrabold text-text">Expiring soon</h2>
          <p className="text-[12px] text-text-muted mt-0.5">{data?.remindersLabel ?? "—"}</p>
        </div>
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-white text-[11px] font-bold uppercase tracking-[0.06em] text-text-muted">
                <th className="py-3 pl-6 pr-3">Person</th>
                <th className="py-3 px-3">Store</th>
                <th className="py-3 px-3">Certification</th>
                <th className="py-3 px-3">Expires</th>
                <th className="py-3 pl-3 pr-6 text-right">Course</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {!loading && !data?.expiringSoon.length && (
                <tr>
                  <td colSpan={5} className="py-8 px-6 text-center text-[13px] text-text-muted">
                    Nothing expires in the next 30 days.
                  </td>
                </tr>
              )}
              {(data?.expiringSoon ?? []).map((row) => {
                const actionable = data?.canAssign && row.assignmentId;
                return (
                  <tr
                    key={`${row.userId}-${row.moduleCode}`}
                    onClick={() => actionable && setActing(row)}
                    className={cn("bg-white hover:bg-background-subtle", actionable && "cursor-pointer")}
                  >
                    <td className="py-3.5 pl-6 pr-3">
                      <p className="text-[13px] font-bold text-text">{row.personName}</p>
                      <p className="text-[11px] text-text-muted">{row.roleName}</p>
                    </td>
                    <td className="py-3.5 px-3 text-[13px] text-text-secondary">{row.storeName}</td>
                    <td className="py-3.5 px-3 text-[13px] text-text-secondary">{row.moduleName}</td>
                    <td className={cn("py-3.5 px-3 text-[13px] tnum", row.expired ? "text-error font-semibold" : "text-text-secondary")}>
                      {row.expired ? `Expired ${row.expiresLabel}` : row.expiresLabel}
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right">
                      <Badge className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-bold border-0", TONE_STYLE[row.tone])}>{row.statusLabel}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <EditCertificationDrawer
        open={certDrawerOpen}
        moduleCode={editingCode}
        roles={data?.roles ?? []}
        canEdit={!!data?.canEdit}
        onClose={() => {
          setCertDrawerOpen(false);
          setEditingCode(null);
        }}
        onSaved={(m, created) => {
          setCertDrawerOpen(false);
          setEditingCode(null);
          showToast(created ? `Added "${m.name}"` : `Saved "${m.name}"`);
          void load();
        }}
        onArchived={(name) => {
          setCertDrawerOpen(false);
          setEditingCode(null);
          showToast(`Archived "${name}"`);
          void load();
        }}
      />

      {data && (
        <AssignTrainingDrawer
          open={assignDrawerOpen}
          modules={data.modules}
          roles={data.roles}
          stores={data.stores}
          scopeLabel={data.scopeLabel}
          today={data.today}
          onClose={() => setAssignDrawerOpen(false)}
          onAssigned={(message) => {
            setAssignDrawerOpen(false);
            showToast(message);
            void load();
          }}
        />
      )}

      {acting && data && (
        <ExpiringActions
          row={acting}
          today={data.today}
          onClose={() => setActing(null)}
          onDone={(message) => {
            setActing(null);
            showToast(message);
            void load();
          }}
        />
      )}
    </div>
  );
}

function Kpi({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <Card className="rounded-[16px] p-5 flex flex-col justify-between gap-2 bg-white">
      <span className="font-sans text-[12px] font-semibold text-text-muted truncate">{label}</span>
      <span className="text-price-l font-display font-extrabold text-text tnum">{value}</span>
      <span className="font-sans text-[12px] text-text-muted truncate">{detail}</span>
    </Card>
  );
}

/** What a manager can do about someone's expiring certificate: book them, record the new one, nudge them. */
function ExpiringActions({ row, today, onClose, onDone }: { row: ExpiringRow; today: string; onClose: () => void; onDone: (message: string) => void }) {
  const [bookOn, setBookOn] = React.useState(row.bookedOn ?? today);
  const [issuedOn, setIssuedOn] = React.useState(today);
  const [ref, setRef] = React.useState("");
  const [busy, setBusy] = React.useState<"book" | "record" | "remind" | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const id = row.assignmentId!;

  const run = async (kind: "book" | "record" | "remind") => {
    setBusy(kind);
    setErrorMsg(null);
    try {
      if (kind === "book") {
        await StaffTrainingApi.book(id, bookOn);
        onDone(`Booked ${row.personName} on ${row.moduleName}`);
      } else if (kind === "record") {
        await StaffTrainingApi.record(id, issuedOn, ref.trim() || null);
        onDone(`Recorded ${row.moduleName} for ${row.personName}`);
      } else {
        await StaffTrainingApi.remind(id);
        onDone(`Reminded ${row.personName}`);
      }
    } catch (err) {
      setErrorMsg(errorText(err));
    } finally {
      setBusy(null);
    }
  };

  const input = "h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus tnum";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#0F2340]/35 backdrop-blur-[1px]" onClick={onClose} aria-hidden="true" />
      <div role="dialog" aria-modal="true" className="relative z-10 w-full max-w-[420px] rounded-[16px] bg-white p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-[18px] font-extrabold text-text">{row.personName}</h2>
            <p className="text-[12px] text-text-muted">
              {row.moduleName} · {row.expired ? "expired" : "expires"} {row.expiresLabel} · {row.statusLabel}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-text-secondary cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        {errorMsg && <div className="rounded-[10px] bg-error-surface px-3.5 py-2.5 text-[12px] text-error">{errorMsg}</div>}

        {row.delivery === "EXTERNAL" && (
          <div className="space-y-1.5">
            <label className="block text-[12px] font-bold text-text">Booked on the course</label>
            <div className="flex gap-2">
              <input type="date" min={today} value={bookOn} onChange={(e) => setBookOn(e.target.value)} className={input} />
              <Button type="button" variant="workspace" onClick={() => run("book")} disabled={!!busy || !bookOn} className="h-10 gap-1.5 shrink-0">
                {busy === "book" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarCheck className="h-4 w-4" />}
                Book
              </Button>
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-[12px] font-bold text-text">{row.delivery === "SIGN_OFF" || row.delivery === "IN_STORE" ? "Signed off on" : "New certificate issued on"}</label>
          <input type="date" max={today} value={issuedOn} onChange={(e) => setIssuedOn(e.target.value)} className={input} />
          {row.delivery === "EXTERNAL" && (
            <input type="text" value={ref} maxLength={255} onChange={(e) => setRef(e.target.value)} placeholder="Certificate number (optional)" className={input} />
          )}
          <Button type="button" variant="default" onClick={() => run("record")} disabled={!!busy || !issuedOn} className="w-full h-10 gap-1.5">
            {busy === "record" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileCheck2 className="h-4 w-4" />}
            {row.delivery === "SIGN_OFF" || row.delivery === "IN_STORE" ? "Sign off" : "Record certificate"}
          </Button>
        </div>

        <Button type="button" variant="workspace" onClick={() => run("remind")} disabled={!!busy} className="w-full h-10 gap-1.5">
          {busy === "remind" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bell className="h-4 w-4" />}
          Send a reminder
        </Button>
      </div>
    </div>
  );
}
