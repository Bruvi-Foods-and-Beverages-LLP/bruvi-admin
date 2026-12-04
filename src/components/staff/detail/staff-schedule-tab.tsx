"use client";

import * as React from "react";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStaffEvents } from "@/hooks/use-staff-events";
import { clock, clockAt, dayLabel, dayMonth } from "@/lib/api/staff-management";
import {
  hoursLabel,
  StaffInsightsApi,
  type ScheduleShift,
  type ShiftAttendance,
  type ShiftOutcome,
  type StaffSchedule,
} from "@/lib/api/staff-insights";
import { cn } from "@/lib/utils/cn";
import { Chip, Section, Segmented, TabError, TabLoading, Tile, useTabData, type Tone } from "./parts";

const OUTCOME: Record<ShiftOutcome, { label: string; tone: Tone }> = {
  UPCOMING: { label: "Booked", tone: "brand" },
  IN_PROGRESS: { label: "On now", tone: "info" },
  ON_TIME: { label: "On time", tone: "success" },
  LATE: { label: "Late", tone: "warning" },
  NO_SHOW: { label: "Missed", tone: "error" },
  LEAVE: { label: "Leave", tone: "neutral" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
  DRAFT: { label: "Draft", tone: "neutral" },
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function StaffScheduleTab({
  staffId,
  homeStoreId,
  onAddShift,
}: {
  staffId: string;
  homeStoreId: string | null;
  /** Shown when this admin may edit the person's home store rota. */
  onAddShift?: () => void;
}) {
  const [pastDays, setPastDays] = React.useState<14 | 28>(14);
  const { data, error, reload } = useTabData(() => StaffInsightsApi.schedule(staffId, { pastDays, nextDays: 14 }), [staffId, pastDays]);
  useStaffEvents(React.useCallback(() => void reload(), [reload]), staffId);

  if (error && !data) return <TabError message={error} onRetry={() => void reload()} />;
  if (!data) return <TabLoading />;

  const { past, upcoming } = data.summary;
  const tz = data.timezone;
  const counted = past.onTime + past.late + past.noShows;
  const history = data.days
    .filter((d) => d.date <= data.today)
    .flatMap((d) => d.shifts.filter((s) => ["ON_TIME", "LATE", "NO_SHOW", "IN_PROGRESS", "LEAVE", "CANCELLED"].includes(s.outcome)))
    .reverse();
  const extras = data.days.flatMap((d) => d.unscheduled.map((a) => ({ date: d.date, attendance: a })));

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile
          label={`Worked · last ${pastDays} days`}
          value={hoursLabel(past.workedMinutes)}
          detail={`of ${hoursLabel(past.scheduledMinutes)} scheduled`}
        />
        <Tile
          label="On time"
          value={counted ? `${Math.round((past.onTime / counted) * 100)}%` : "—"}
          detail={counted ? `${past.onTime} of ${counted} shifts` : "No finished shifts yet"}
        />
        <Tile
          label="Late · missed"
          value={`${past.late} · ${past.noShows}`}
          detail={past.late ? `Late by ${past.averageLateMinutes} min on average` : past.noShows ? "Missed shifts need a word" : "None"}
        />
        <Tile
          label="Next 2 weeks"
          value={hoursLabel(upcoming.scheduledMinutes)}
          detail={[
            `${upcoming.shifts} shifts`,
            upcoming.drafts ? `${upcoming.drafts} draft` : null,
            upcoming.swapsPending ? `${upcoming.swapsPending} swap pending` : null,
            upcoming.leaveDays ? `${upcoming.leaveDays} leave` : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        />
      </div>

      <Section
        title="Rota & attendance"
        meta={`${dayMonth(data.from)} – ${dayMonth(data.until)}`}
        actions={
          <>
            <Segmented
              label="How far back"
              value={pastDays}
              onChange={setPastDays}
              options={[
                { value: 14, label: "2 weeks back" },
                { value: 28, label: "4 weeks back" },
              ]}
            />
            {onAddShift && (
              <Button type="button" variant="workspace" size="compact" onClick={onAddShift} className="px-3">
                Add shift
              </Button>
            )}
            <Link
              href={homeStoreId ? `/staff/shifts?store=${homeStoreId}&week=${data.today}` : "/staff/shifts"}
              className="text-label-semi text-primary hover:underline"
            >
              Open rota →
            </Link>
          </>
        }
      >
        <CalendarGrid schedule={data} />
        <Legend />
      </Section>

      <Section title="Shift history" meta={`${history.length} shifts${extras.length ? ` · ${extras.length} unplanned` : ""}`}>
        {history.length === 0 && extras.length === 0 ? (
          <p className="text-body-s text-text-secondary">No past shifts in this range.</p>
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border text-caption text-text-muted">
                  <th className="px-5 pb-2.5 font-medium">Day</th>
                  <th className="pb-2.5 font-medium">Planned</th>
                  <th className="pb-2.5 font-medium">Clocked</th>
                  <th className="pb-2.5 font-medium">Worked</th>
                  <th className="pb-2.5 font-medium">Break</th>
                  <th className="pb-2.5 font-medium">Location</th>
                  <th className="pb-2.5 font-medium">Outcome</th>
                  <th className="pb-2.5 pr-5 font-medium">Handover</th>
                </tr>
              </thead>
              <tbody>
                {history.map((s) => (
                  <HistoryRow key={s.id} shift={s} tz={tz} />
                ))}
                {extras.map((e) => (
                  <tr key={`${e.date}-${e.attendance.clockInAt}`} className="border-b border-border/60 last:border-0 text-body-s">
                    <td className="px-5 py-3 text-label-semi text-text tnum">{dayMonth(e.date)}</td>
                    <td className="py-3 text-text-muted">Not on the rota</td>
                    <AttendanceCells attendance={e.attendance} tz={tz} />
                    <td className="py-3">
                      <Chip tone="info">Unplanned</Chip>
                    </td>
                    <td className="py-3 pr-5 text-caption text-text-secondary">{e.attendance.handoverNote ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
}

function CalendarGrid({ schedule }: { schedule: StaffSchedule }) {
  // Pad to whole Monday–Sunday weeks.
  const first = new Date(`${schedule.days[0].date}T00:00:00Z`).getUTCDay();
  const lead = (first + 6) % 7;
  const cells: (StaffSchedule["days"][number] | null)[] = [...Array(lead).fill(null), ...schedule.days];
  while (cells.length % 7) cells.push(null);

  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[760px] grid-cols-7 gap-2">
        {WEEKDAYS.map((d) => (
          <p key={d} className="px-1 text-overline uppercase text-text-muted">
            {d}
          </p>
        ))}
        {cells.map((day, i) =>
          day ? <DayCell key={day.date} day={day} today={schedule.today} tz={schedule.timezone} /> : <div key={`pad-${i}`} />,
        )}
      </div>
    </div>
  );
}

function DayCell({ day, today, tz }: { day: StaffSchedule["days"][number]; today: string; tz: string }) {
  const shifts = day.shifts.filter((s) => s.outcome !== "CANCELLED");
  const isToday = day.date === today;
  const future = day.date > today;
  const first = shifts[0];
  const kind = !first ? "off" : first.status === "LEAVE" ? "leave" : first.swap ? "swap" : "shift";

  return (
    <div
      className={cn(
        "flex min-h-[92px] flex-col gap-1 rounded-[4px] p-2.5 text-caption",
        kind === "swap" && "border border-dashed border-warning bg-warning-surface",
        (kind === "off" || kind === "leave") && "bg-background-subtle",
        kind === "shift" && (future || isToday ? "bg-surface-brand" : "bg-background-subtle"),
        isToday && "ring-2 ring-primary",
      )}
    >
      <p className={cn("text-caption-bold tnum", isToday ? "text-primary" : "text-text")}>
        {dayLabel(day.date)}
        {isToday ? " · today" : ""}
      </p>
      {kind === "off" && day.unscheduled.length === 0 && <p className="text-text-muted">Off</p>}
      {kind === "leave" && <p className="text-text-secondary">Leave</p>}
      {kind !== "off" &&
        kind !== "leave" &&
        shifts.map((s) => (
          <div key={s.id} className="flex flex-col gap-1">
            <p className="text-text-secondary tnum">
              {short(s.start)}–{short(s.end)}
            </p>
            <p className={cn("truncate", s.swap ? "text-warning" : "text-primary")}>
              {s.swap ? `Swap ⇄ ${s.swap.toName ?? "?"}` : (s.stationName ?? s.stationKind ?? "Shift")}
            </p>
            {s.outcome !== "UPCOMING" && (
              <span title={titleOf(s, tz)}>
                <Chip tone={OUTCOME[s.outcome].tone} className="px-2">
                  {s.outcome === "LATE" && s.attendance ? `Late ${s.attendance.lateMinutes}m` : OUTCOME[s.outcome].label}
                </Chip>
              </span>
            )}
          </div>
        ))}
      {day.unscheduled.map((a) => (
        <span key={a.clockInAt} title={`Clocked in ${clockAt(a.clockInAt, tz)} without a rota shift`}>
          <Chip tone="info" className="px-2">
            Unplanned {hoursLabel(a.workedMinutes)}
          </Chip>
        </span>
      ))}
    </div>
  );
}

function HistoryRow({ shift, tz }: { shift: ScheduleShift; tz: string }) {
  const o = OUTCOME[shift.outcome];
  return (
    <tr className="border-b border-border/60 last:border-0 text-body-s">
      <td className="px-5 py-3">
        <p className="text-label-semi text-text tnum">{dayMonth(shift.date)}</p>
        <p className="text-caption text-text-muted">{shift.stationName ?? shift.stationKind ?? shift.roleLabel ?? ""}</p>
      </td>
      <td className="py-3 text-text tnum">
        {shift.status === "LEAVE" ? "Leave" : `${clock(shift.start)} – ${clock(shift.end)}`}
        {shift.breakMinutes > 0 && shift.status !== "LEAVE" && <p className="text-caption text-text-muted">{shift.breakMinutes} min break</p>}
      </td>
      {shift.attendance ? (
        <AttendanceCells attendance={shift.attendance} tz={tz} />
      ) : (
        <>
          <td className="py-3 text-text-muted">—</td>
          <td className="py-3 text-text-muted">—</td>
          <td className="py-3 text-text-muted">—</td>
          <td className="py-3 text-text-muted">—</td>
        </>
      )}
      <td className="py-3">
        <Chip tone={o.tone} dot>
          {shift.outcome === "LATE" && shift.attendance ? `Late ${shift.attendance.lateMinutes} min` : o.label}
        </Chip>
        {shift.attendance && shift.attendance.leftEarlyMinutes > 10 && (
          <p className="mt-1 text-caption text-warning tnum">Left {shift.attendance.leftEarlyMinutes} min early</p>
        )}
        {shift.outcome === "CANCELLED" && shift.cancelReason && (
          <p className="mt-1 text-caption text-text-muted">{shift.cancelReason}</p>
        )}
      </td>
      <td className="max-w-[240px] py-3 pr-5 text-caption text-text-secondary">{shift.attendance?.handoverNote ?? "—"}</td>
    </tr>
  );
}

function AttendanceCells({ attendance: a, tz }: { attendance: ShiftAttendance; tz: string }) {
  return (
    <>
      <td className="py-3 text-text tnum">
        {clockAt(a.clockInAt, tz)} – {a.clockOutAt ? clockAt(a.clockOutAt, tz) : "now"}
      </td>
      <td className="py-3 text-label-semi text-text tnum">{hoursLabel(a.workedMinutes)}</td>
      <td className="py-3 text-text-secondary tnum">{a.breakMinutes ? `${a.breakMinutes} min` : "—"}</td>
      <td className="py-3">
        <span
          className={cn("inline-flex items-center gap-1 text-caption-bold", a.geofenceVerified ? "text-success" : "text-warning")}
          title={a.geofenceDistanceM != null ? `${a.geofenceDistanceM} m from the store` : undefined}
        >
          <MapPin className="h-3.5 w-3.5" />
          {a.geofenceVerified ? "At store" : "Not verified"}
        </span>
      </td>
    </>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-3 text-caption text-text-muted">
      {(["ON_TIME", "LATE", "NO_SHOW", "IN_PROGRESS", "DRAFT"] as ShiftOutcome[]).map((k) => (
        <Chip key={k} tone={OUTCOME[k].tone} dot>
          {OUTCOME[k].label}
        </Chip>
      ))}
      <span>On time means clocked in within 5 min of the start.</span>
    </div>
  );
}

function short(time: string) {
  return clock(time).replace(" am", "").replace(" pm", "");
}

function titleOf(s: ScheduleShift, tz: string) {
  if (!s.attendance) return OUTCOME[s.outcome].label;
  const a = s.attendance;
  return `In ${clockAt(a.clockInAt, tz)}${a.clockOutAt ? ` · out ${clockAt(a.clockOutAt, tz)}` : ""} · ${hoursLabel(a.workedMinutes)} worked`;
}
