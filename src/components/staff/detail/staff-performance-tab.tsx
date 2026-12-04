"use client";

import * as React from "react";
import {
  ClipboardCheck,
  Coffee,
  Footprints,
  LogIn,
  LogOut,
  PackageCheck,
  Play,
  Smartphone,
  Thermometer,
  TriangleAlert,
  CircleCheck,
  CupSoda,
} from "lucide-react";
import { useStaffEvents } from "@/hooks/use-staff-events";
import { dayLabel, dayMonth } from "@/lib/api/staff-management";
import {
  hoursLabel,
  makeTime,
  relativeTime,
  StaffInsightsApi,
  type ActivityKind,
  type PerformanceDay,
  type PerformanceTotals,
} from "@/lib/api/staff-insights";
import { cn } from "@/lib/utils/cn";
import { dotClass, Section, Segmented, TabError, TabLoading, Tile, useTabData } from "./parts";
import { StaffAppLoggingCard } from "./staff-app-logging";

type Range = 7 | 14 | 30;

const ACTIVITY_ICON: Record<ActivityKind, React.ComponentType<{ className?: string }>> = {
  CLOCK_IN: LogIn,
  CLOCK_OUT: LogOut,
  BREAK_START: Coffee,
  BREAK_END: Footprints,
  ORDER_STARTED: Play,
  ORDER_READY: CupSoda,
  ORDER_HANDED_OVER: PackageCheck,
  CHECKLIST_SUBMITTED: ClipboardCheck,
  TASK_DONE: CircleCheck,
  TEMPERATURE_LOGGED: Thermometer,
  ISSUE_REPORTED: TriangleAlert,
  APP_SIGNED_IN: Smartphone,
};

export function StaffPerformanceTab({ staffId, canManage }: { staffId: string; canManage: boolean }) {
  const [days, setDays] = React.useState<Range>(7);
  const { data, error, reload } = useTabData(() => StaffInsightsApi.performance(staffId, days), [staffId, days]);
  useStaffEvents(React.useCallback(() => void reload(), [reload]), staffId);

  if (error && !data) return <TabError message={error} onRetry={() => void reload()} />;
  if (!data) return <TabLoading />;

  const t = data.totals;
  const p = data.previous;
  const tz = data.timezone;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-caption text-text-muted tnum">
          {dayMonth(data.from)} – {dayMonth(data.until)} · compared with the {days} days before
        </p>
        <Segmented
          label="Period"
          value={days}
          onChange={setDays}
          options={[
            { value: 7, label: "7 days" },
            { value: 14, label: "14 days" },
            { value: 30, label: "30 days" },
          ]}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile
          label="Hours worked"
          value={hoursLabel(t.workedMinutes)}
          delta={delta(t.workedMinutes, p.workedMinutes, (d) => `${d > 0 ? "+" : "−"}${hoursLabel(Math.abs(d))}`, null)}
          detail={`${hoursLabel(t.scheduledMinutes)} scheduled · ${t.shifts} shifts`}
        />
        <Tile
          label="Punctuality"
          value={t.punctualityPercent == null ? "—" : `${t.punctualityPercent}%`}
          delta={
            t.punctualityPercent != null && p.punctualityPercent != null
              ? delta(t.punctualityPercent, p.punctualityPercent, (d) => `${d > 0 ? "▲" : "▼"} ${Math.abs(d)} pts`, true)
              : null
          }
          detail={`${t.lateShifts} late · ${t.noShows} missed`}
        />
        <Tile
          label="Avg make time"
          value={makeTime(t.averageMakeSeconds)}
          delta={
            t.averageMakeSeconds != null && p.averageMakeSeconds != null
              ? delta(t.averageMakeSeconds, p.averageMakeSeconds, (d) => `${d > 0 ? "▲" : "▼"} ${makeTime(Math.abs(d))}`, false)
              : null
          }
          detail="Start to ready, per order"
        />
        <Tile
          label="Orders made"
          value={String(t.ordersReady)}
          delta={delta(t.ordersReady, p.ordersReady, (d) => `${d > 0 ? "+" : "−"}${Math.abs(d)}`, true)}
          detail={`${t.itemsMade} drinks · ${t.handovers} handed over`}
        />
        <Tile
          label="Checklists"
          value={String(t.checklistsSubmitted)}
          delta={delta(t.checklistsSubmitted, p.checklistsSubmitted, (d) => `${d > 0 ? "+" : "−"}${Math.abs(d)}`, true)}
          detail={`${t.checklistItems} items ticked`}
        />
        <Tile
          label="Tasks done"
          value={String(t.tasksDone)}
          delta={delta(t.tasksDone, p.tasksDone, (d) => `${d > 0 ? "+" : "−"}${Math.abs(d)}`, true)}
          detail="Cleaning, restock and other store tasks"
        />
        <Tile
          label="Temperature checks"
          value={String(t.temperatureReadings)}
          detail={t.temperatureFailed ? `${t.temperatureFailed} out of range` : "All in range"}
        />
        <Tile label="Issues reported" value={String(t.issuesReported)} detail="Equipment and store problems raised" />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Section title="Hours by day" meta={`${hoursLabel(t.workedMinutes)} worked of ${hoursLabel(t.scheduledMinutes)}`}>
            <HoursChart days={data.days} />
          </Section>

          <Section title="Day by day">
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-body-s">
                <thead>
                  <tr className="border-b border-border text-caption text-text-muted">
                    <th className="px-5 pb-2.5 font-medium">Day</th>
                    <th className="pb-2.5 font-medium">Worked</th>
                    <th className="pb-2.5 font-medium">Late</th>
                    <th className="pb-2.5 font-medium">Orders</th>
                    <th className="pb-2.5 font-medium">Make time</th>
                    <th className="pb-2.5 font-medium">Checklists</th>
                    <th className="pb-2.5 font-medium">Tasks</th>
                    <th className="pb-2.5 pr-5 font-medium">Temps</th>
                  </tr>
                </thead>
                <tbody>
                  {[...data.days].reverse().map((d) => (
                    <tr key={d.date} className="border-b border-border/60 last:border-0 tnum">
                      <td className="px-5 py-2.5 text-label-semi text-text">{dayMonth(d.date)}</td>
                      <td className="py-2.5 text-text">
                        {d.workedMinutes || d.scheduledMinutes ? (
                          <>
                            {hoursLabel(d.workedMinutes)}
                            <span className="text-text-muted"> / {hoursLabel(d.scheduledMinutes)}</span>
                          </>
                        ) : (
                          <span className="text-text-muted">Off</span>
                        )}
                      </td>
                      <td className={cn("py-2.5", d.noShows ? "text-error" : d.lateMinutes ? "text-warning" : "text-text-muted")}>
                        {d.noShows ? "Missed" : d.lateMinutes ? `${d.lateMinutes} min` : "—"}
                      </td>
                      <td className="py-2.5 text-text">{d.ordersReady || "—"}</td>
                      <td className="py-2.5 text-text">{makeTime(d.averageMakeSeconds)}</td>
                      <td className="py-2.5 text-text">{d.checklistsSubmitted ? `${d.checklistsSubmitted} · ${d.checklistItems} items` : "—"}</td>
                      <td className="py-2.5 text-text">{d.tasksDone || "—"}</td>
                      <td className={cn("py-2.5 pr-5", d.temperatureFailed ? "text-error" : "text-text")}>
                        {d.temperatureReadings ? `${d.temperatureReadings}${d.temperatureFailed ? ` · ${d.temperatureFailed} out` : ""}` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </div>

        <div className="flex flex-col gap-4">
          <Section title="Recent activity" meta={data.activity.length ? `${data.activity.length} latest` : undefined}>
            {data.activity.length === 0 ? (
              <p className="text-body-s text-text-secondary">Nothing recorded in this period.</p>
            ) : (
              <ol className="relative flex max-h-[560px] flex-col gap-3 overflow-y-auto pr-1">
                {data.activity.map((a, i) => {
                  const Icon = ACTIVITY_ICON[a.kind];
                  return (
                    <li key={`${a.at}-${i}`} className="flex items-start gap-3">
                      <span className="relative mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-background-subtle text-text-secondary">
                        <Icon className="h-3.5 w-3.5" />
                        {a.tone !== "neutral" && (
                          <span className={cn("absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full ring-2 ring-surface", dotClass(a.tone))} />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-label-semi text-text">{a.title}</p>
                        <p className="text-caption text-text-muted tnum">
                          {[relativeTime(a.at, tz), a.detail].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </Section>

          <StaffAppLoggingCard staffId={staffId} canManage={canManage} />
        </div>
      </div>
    </div>
  );
}

/** Worked hours per day over the scheduled hours, one hue; hover for the numbers. */
function HoursChart({ days }: { days: PerformanceDay[] }) {
  const max = Math.max(60, ...days.map((d) => Math.max(d.workedMinutes, d.scheduledMinutes)));
  const [hover, setHover] = React.useState<string | null>(null);
  const labelEvery = days.length > 14 ? 5 : 1;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-4 text-caption text-text-secondary">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-primary" /> Worked
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-track" /> Scheduled
        </span>
      </div>
      <div className="relative">
        {/* Recessive grid: top line only, the scale is in the tooltip. */}
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-border" />
        <p className="pointer-events-none absolute -top-2 right-0 bg-surface pl-1 text-caption text-text-muted tnum">{hoursLabel(max)}</p>
        <div className="flex h-[180px] items-end gap-[2px] border-b border-border">
          {days.map((d) => {
            const scheduled = (d.scheduledMinutes / max) * 100;
            const worked = (d.workedMinutes / max) * 100;
            return (
              <div
                key={d.date}
                className="relative flex h-full flex-1 cursor-default items-end justify-center"
                onMouseEnter={() => setHover(d.date)}
                onMouseLeave={() => setHover((h) => (h === d.date ? null : h))}
                aria-label={`${dayMonth(d.date)}: ${hoursLabel(d.workedMinutes)} worked of ${hoursLabel(d.scheduledMinutes)}`}
              >
                <div className="relative flex h-full w-full max-w-[40px] items-end">
                  <div className="absolute inset-x-0 bottom-0 rounded-t-[4px] bg-track" style={{ height: `${scheduled}%` }} />
                  <div className="absolute inset-x-[6px] bottom-0 rounded-t-[4px] bg-primary" style={{ height: `${worked}%` }} />
                </div>
                {hover === d.date && (
                  <div className="absolute bottom-full z-10 mb-2 w-max rounded-[8px] bg-surface-inverse px-2.5 py-1.5 text-caption text-white shadow-floating tnum">
                    <p className="text-caption-bold">{dayMonth(d.date)}</p>
                    <p>
                      {hoursLabel(d.workedMinutes)} worked · {hoursLabel(d.scheduledMinutes)} scheduled
                    </p>
                    {d.ordersReady > 0 && <p>{d.ordersReady} orders</p>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-1.5 flex gap-[2px]">
          {days.map((d, i) => (
            <p key={d.date} className="flex-1 text-center text-caption text-text-muted tnum">
              {i % labelEvery === 0 || i === days.length - 1 ? dayLabel(d.date) : ""}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * The change from the period before. [upIsGood]: true when more is better, false when less
 * is better (make time), null when neither (hours).
 */
function delta(
  now: number,
  before: number,
  format: (d: number) => string,
  upIsGood: boolean | null,
): { text: string; good: boolean | null } | null {
  const d = now - before;
  if (!d) return { text: "Same as before", good: null };
  return { text: `${format(d)} vs before`, good: upIsGood === null ? null : d > 0 === upIsGood };
}

export type { PerformanceTotals };
