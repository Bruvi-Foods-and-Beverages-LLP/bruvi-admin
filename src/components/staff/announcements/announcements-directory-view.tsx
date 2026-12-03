"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Megaphone, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StaffTabBar } from "@/components/staff/staff-header-and-tabs";
import { AnnouncementReadersDrawer } from "@/components/staff/announcements/announcement-readers-drawer";
import {
  StaffAnnouncementsApi,
  type AnnouncementItem,
  type AnnouncementStatus,
  type AnnouncementsDashboardData,
} from "@/lib/api/staff-announcements";
import { cn } from "@/lib/utils/cn";

const STATUS_STYLE: Record<AnnouncementStatus, { label: string; className: string }> = {
  LIVE: { label: "Live", className: "bg-success-surface text-success" },
  SCHEDULED: { label: "Scheduled", className: "bg-info-surface text-info" },
  DRAFT: { label: "Draft", className: "bg-gray-100 text-text-secondary" },
};

export function AnnouncementsDirectoryView() {
  const router = useRouter();
  const [data, setData] = React.useState<AnnouncementsDashboardData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [activeReaderAnn, setActiveReaderAnn] = React.useState<AnnouncementItem | null>(null);
  const [toast, setToast] = React.useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  React.useEffect(() => {
    StaffAnnouncementsApi.getDashboard()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  const handleRowClick = (ann: AnnouncementItem) => {
    if (ann.status === "LIVE") {
      setActiveReaderAnn(ann);
    } else {
      router.push(`/staff/announcements/new?id=${encodeURIComponent(ann.id)}`);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-10">
      {/* Header matching A148 */}
      <div className="w-full flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="font-sans text-[11px] leading-4 font-semibold tracking-[0.06em] uppercase text-text-muted">
            STAFF · ALL 12 STORES
          </span>
          <h1 className="text-display-s font-display font-black text-text tracking-[-0.96px]">
            Announcements
          </h1>
        </div>

        <Button
          type="button"
          variant="default"
          size="compact"
          onClick={() => router.push("/staff/announcements/new")}
          className="gap-1.5"
        >
          <Megaphone className="h-4 w-4" />
          <span>New announcement</span>
        </Button>
      </div>

      <StaffTabBar active="announcements" />

      {toast && (
        <div className="rounded-[12px] bg-gray-900 text-white px-4 py-2.5 text-[13px] font-medium flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="rounded-[16px] p-5 flex flex-col justify-between gap-2 bg-white">
          <span className="font-sans text-[12px] font-semibold text-text-muted">Live</span>
          <span className="text-price-l font-display font-extrabold text-text tnum">
            {loading ? "—" : data?.kpis.live ?? 0}
          </span>
          <span className="font-sans text-[12px] text-text-muted">
            {data?.kpis.liveDetail ?? "In the staff app now"}
          </span>
        </Card>

        <Card className="rounded-[16px] p-5 flex flex-col justify-between gap-2 bg-white">
          <span className="font-sans text-[12px] font-semibold text-text-muted">Scheduled</span>
          <span className="text-price-l font-display font-extrabold text-text tnum">
            {loading ? "—" : data?.kpis.scheduled ?? 0}
          </span>
          <span className="font-sans text-[12px] text-text-muted">
            {data?.kpis.scheduledDetail ?? "None scheduled"}
          </span>
        </Card>

        <Card className="rounded-[16px] p-5 flex flex-col justify-between gap-2 bg-white">
          <span className="font-sans text-[12px] font-semibold text-text-muted">Read rate</span>
          <span className="text-price-l font-display font-extrabold text-text tnum">
            {loading ? "—" : `${data?.kpis.readRatePct ?? 0}%`}
          </span>
          <span className="font-sans text-[12px] text-text-muted">
            {data?.kpis.readRateDetail ?? "Last 30 days"}
          </span>
        </Card>

        <div className="rounded-[16px] border border-warning/20 bg-[#FEF5E7] p-5 flex flex-col justify-between gap-2">
          <span className="font-sans text-[12px] font-semibold text-text-secondary">
            Must-read, not yet
          </span>
          <span className="text-price-l font-display font-extrabold text-text tnum">
            {loading ? "—" : data?.kpis.mustReadNotYet ?? 0}
          </span>
          <span className="font-sans text-[12px] text-text-secondary truncate">
            {data?.kpis.mustReadDetail ?? "All caught up"}
          </span>
        </div>
      </div>

      {/* Announcements Table */}
      <Card className="rounded-[16px] border border-border bg-white shadow-2xs overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-white text-[11px] font-bold uppercase tracking-[0.06em] text-text-muted">
                <th className="py-3 pl-6 pr-3">Announcement</th>
                <th className="py-3 px-3">Audience</th>
                <th className="py-3 px-3">Sent</th>
                <th className="py-3 px-3 text-center">Must read</th>
                <th className="py-3 px-3 text-right">Read</th>
                <th className="py-3 pl-3 pr-6 text-right">Status</th>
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
              ) : (
                (data?.announcements ?? []).map((ann) => {
                  const badge = STATUS_STYLE[ann.status];
                  return (
                    <tr
                      key={ann.id}
                      onClick={() => handleRowClick(ann)}
                      className="bg-white hover:bg-background-subtle transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 pl-6 pr-3">
                        <p className="text-[13px] font-bold text-text">{ann.title}</p>
                        <p className="text-[11px] text-text-muted">{ann.author}</p>
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="text-[13px] font-semibold text-text">{ann.audienceStore}</p>
                        <p className="text-[11px] text-text-muted">{ann.audienceRoles}</p>
                      </td>
                      <td className="py-3.5 px-3 text-[13px] text-text-secondary tnum">
                        {ann.sentLabel ?? "—"}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        {ann.mustRead ? (
                          <CheckCircle2 className="inline-block h-4 w-4 text-success" />
                        ) : (
                          <span className="text-[13px] text-text-muted">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right text-[13px] font-bold text-text tnum">
                        {ann.readPct !== null ? `${ann.readCount} · ${ann.readPct}%` : "—"}
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right">
                        <Badge
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[11px] font-bold border-0",
                            badge.className,
                          )}
                        >
                          {badge.label}
                        </Badge>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <AnnouncementReadersDrawer
        announcement={activeReaderAnn}
        onClose={() => setActiveReaderAnn(null)}
        onRemind={(ann, count) => {
          setActiveReaderAnn(null);
          showToast(`Sent reminder to ${count} people for "${ann.title}"`);
        }}
      />
    </div>
  );
}
