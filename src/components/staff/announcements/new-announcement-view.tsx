"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Calendar, Check, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { StaffTabBar } from "@/components/staff/staff-header-and-tabs";
import { StaffAnnouncementsApi } from "@/lib/api/staff-announcements";
import { cn } from "@/lib/utils/cn";

const ROLE_CHIPS = [
  { id: "everyone", label: "Everyone" },
  { id: "store_managers", label: "Store managers" },
  { id: "shift_leads", label: "Shift leads" },
  { id: "baristas", label: "Baristas" },
  { id: "cashiers", label: "Cashiers" },
  { id: "kitchen", label: "Kitchen" },
];

export function NewAnnouncementView() {
  const router = useRouter();
  const params = useSearchParams();
  const editId = params.get("id");

  const [stores, setStores] = React.useState<Array<{ id: string; name: string; staffCount: number }>>([]);
  const [title, setTitle] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [storeScope, setStoreScope] = React.useState<"ALL" | "CUSTOM">("ALL");
  const [selectedStoreIds, setSelectedStoreIds] = React.useState<string[]>([]);
  const [roleIds, setRoleIds] = React.useState<string[]>(["everyone"]);
  const [whenMode, setWhenMode] = React.useState<"NOW" | "SCHEDULE">("SCHEDULE");
  const [day, setDay] = React.useState("2026-10-08");
  const [time, setTime] = React.useState("18:00");
  const [takeDownDay, setTakeDownDay] = React.useState("2026-11-15");
  const [mustRead, setMustRead] = React.useState(true);
  const [pinToTop, setPinToTop] = React.useState(true);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    StaffAnnouncementsApi.getDashboard().then((dash) => {
      setStores(dash.stores);
      if (editId) {
        const found = dash.announcements.find((a) => a.id === editId);
        if (found) {
          setTitle(found.title);
          setMessage(found.message);
          setStoreScope(found.storeScope);
          setRoleIds(found.roleIds.length > 0 ? found.roleIds : ["everyone"]);
          setWhenMode(found.status === "SCHEDULED" ? "SCHEDULE" : "NOW");
          if (found.scheduledDay) setDay(found.scheduledDay);
          if (found.scheduledTime) setTime(found.scheduledTime);
          if (found.takeDownDay) setTakeDownDay(found.takeDownDay);
          setMustRead(found.mustRead);
          setPinToTop(found.pinToTop);
        }
      }
    });
  }, [editId]);

  const toggleRole = (id: string) => {
    if (id === "everyone") {
      setRoleIds(["everyone"]);
      return;
    }
    const withoutEveryone = roleIds.filter((r) => r !== "everyone");
    const next = withoutEveryone.includes(id)
      ? withoutEveryone.filter((r) => r !== id)
      : [...withoutEveryone, id];
    setRoleIds(next.length > 0 ? next : ["everyone"]);
  };

  const toggleStore = (id: string) => {
    setSelectedStoreIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    );
  };

  const formatDayShort = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  };

  const formatTime12 = (t: string) => {
    const [hh, mm] = t.split(":").map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return t;
    const suffix = hh >= 12 ? "pm" : "am";
    const h12 = hh % 12 || 12;
    return `${h12}:${String(mm).padStart(2, "0")} ${suffix}`;
  };

  const handleSubmit = (mode: "DRAFT" | "PUBLISH") => {
    if (mode === "PUBLISH" && title.trim().length < 2) {
      setErrorMsg("Enter an announcement title before sending or scheduling.");
      return;
    }
    router.push("/staff/announcements");
  };

  const storesCount = storeScope === "ALL" ? 12 : Math.max(selectedStoreIds.length, 1);
  const estimatedPeople =
    storeScope === "ALL"
      ? roleIds.includes("everyone")
        ? 190
        : Math.min(190, roleIds.length * 42)
      : Math.max(12, selectedStoreIds.length * 15);
  const rolesSummary = roleIds.includes("everyone")
    ? "everyone"
    : roleIds
        .map((id) => ROLE_CHIPS.find((c) => c.id === id)?.label.toLowerCase() ?? id)
        .join(", ");

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-10">
      {/* Header matching A148.1 */}
      <div className="w-full flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-text-muted">
            <Link href="/staff" className="hover:text-text">
              Staff
            </Link>
            <span>/</span>
            <Link href="/staff/announcements" className="hover:text-text">
              Announcements
            </Link>
          </div>
          <h1 className="text-display-s font-display font-black text-text tracking-[-0.96px]">
            {editId ? "Edit announcement" : "New announcement"}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="workspace"
            size="compact"
            onClick={() => handleSubmit("DRAFT")}
          >
            Save draft
          </Button>
          <Button
            type="button"
            variant="default"
            size="compact"
            onClick={() => handleSubmit("PUBLISH")}
            className="gap-1.5"
          >
            {whenMode === "SCHEDULE" ? (
              <>
                <Calendar className="h-3.5 w-3.5" />
                <span>Schedule</span>
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                <span>Send now</span>
              </>
            )}
          </Button>
        </div>
      </div>

      <StaffTabBar active="announcements" />

      {errorMsg && (
        <div className="rounded-[12px] bg-error-surface px-4 py-2.5 text-[13px] font-medium text-error">
          {errorMsg}
        </div>
      )}

      {/* 2-Column Layout matching A148.1 */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left Column */}
        <div className="space-y-4">
          {/* Message */}
          <Card className="rounded-[16px] border border-border bg-white p-6 space-y-4">
            <h2 className="font-display text-[17px] font-extrabold text-text">Message</h2>
            <div className="space-y-1.5">
              <label className="block text-[12px] font-bold text-text">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="Diwali opening hours"
                className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[12px] font-bold text-text">Message</label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="From Fri 9 Oct to Sun 15 Nov, every store stays open until 11:30 pm on Fridays and Saturdays. Closing checklists and rota move with it."
                className="w-full rounded-[10px] border border-border-input p-3 text-[13px] text-text outline-none focus:border-focus resize-none"
              />
            </div>
          </Card>

          {/* Who gets it */}
          <Card className="rounded-[16px] border border-border bg-white p-6 space-y-4">
            <h2 className="font-display text-[17px] font-extrabold text-text">Who gets it</h2>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setStoreScope("ALL")}
                className={cn(
                  "w-full rounded-[12px] border p-4 text-left flex items-start gap-3 transition-colors cursor-pointer",
                  storeScope === "ALL"
                    ? "border-primary bg-surface-brand/40"
                    : "border-border bg-white hover:bg-background-subtle",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0",
                    storeScope === "ALL" ? "border-primary" : "border-border-input",
                  )}
                >
                  {storeScope === "ALL" && <span className="h-2 w-2 rounded-full bg-primary" />}
                </span>
                <div>
                  <p className="text-[13px] font-bold text-text">All stores</p>
                  <p className="text-[12px] text-text-muted">12 stores</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setStoreScope("CUSTOM")}
                className={cn(
                  "w-full rounded-[12px] border p-4 text-left flex items-start gap-3 transition-colors cursor-pointer",
                  storeScope === "CUSTOM"
                    ? "border-primary bg-surface-brand/40"
                    : "border-border bg-white hover:bg-background-subtle",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0",
                    storeScope === "CUSTOM" ? "border-primary" : "border-border-input",
                  )}
                >
                  {storeScope === "CUSTOM" && <span className="h-2 w-2 rounded-full bg-primary" />}
                </span>
                <div>
                  <p className="text-[13px] font-bold text-text">Choose stores</p>
                </div>
              </button>

              {storeScope === "CUSTOM" && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {stores.map((s) => {
                    const active = selectedStoreIds.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => toggleStore(s.id)}
                        className={cn(
                          "h-8 rounded-full border px-3 text-[12px] font-bold cursor-pointer",
                          active
                            ? "border-surface-inverse bg-surface-inverse text-white"
                            : "border-border-input bg-white text-text",
                        )}
                      >
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2 pt-1">
              <label className="block text-[12px] font-bold text-text">Roles</label>
              <div className="flex flex-wrap gap-2">
                {ROLE_CHIPS.map((r) => {
                  const active = roleIds.includes(r.id);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => toggleRole(r.id)}
                      className={cn(
                        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-bold transition-colors cursor-pointer",
                        active
                          ? "border-surface-inverse bg-surface-inverse text-white"
                          : "border-border-input bg-white text-text hover:bg-background-subtle",
                      )}
                    >
                      {active && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                      <span>{r.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* When */}
          <Card className="rounded-[16px] border border-border bg-white p-6 space-y-4">
            <h2 className="font-display text-[17px] font-extrabold text-text">When</h2>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setWhenMode("NOW")}
                className={cn(
                  "w-full rounded-[12px] border p-4 text-left flex items-center gap-3 transition-colors cursor-pointer",
                  whenMode === "NOW"
                    ? "border-primary bg-surface-brand/40"
                    : "border-border bg-white hover:bg-background-subtle",
                )}
              >
                <span
                  className={cn(
                    "h-4 w-4 rounded-full border flex items-center justify-center shrink-0",
                    whenMode === "NOW" ? "border-primary" : "border-border-input",
                  )}
                >
                  {whenMode === "NOW" && <span className="h-2 w-2 rounded-full bg-primary" />}
                </span>
                <span className="text-[13px] font-bold text-text">Send now</span>
              </button>

              <button
                type="button"
                onClick={() => setWhenMode("SCHEDULE")}
                className={cn(
                  "w-full rounded-[12px] border p-4 text-left flex items-center gap-3 transition-colors cursor-pointer",
                  whenMode === "SCHEDULE"
                    ? "border-primary bg-surface-brand/40"
                    : "border-border bg-white hover:bg-background-subtle",
                )}
              >
                <span
                  className={cn(
                    "h-4 w-4 rounded-full border flex items-center justify-center shrink-0",
                    whenMode === "SCHEDULE" ? "border-primary" : "border-border-input",
                  )}
                >
                  {whenMode === "SCHEDULE" && <span className="h-2 w-2 rounded-full bg-primary" />}
                </span>
                <span className="text-[13px] font-bold text-text">Schedule</span>
              </button>
            </div>

            {whenMode === "SCHEDULE" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-bold text-text">Day</label>
                  <input
                    type="date"
                    value={day}
                    onChange={(e) => setDay(e.target.value)}
                    className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus tnum"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-bold text-text">Time</label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus tnum"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-bold text-text">Take down</label>
                  <input
                    type="date"
                    value={takeDownDay}
                    onChange={(e) => setTakeDownDay(e.target.value)}
                    className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus tnum"
                  />
                </div>
              </div>
            )}
          </Card>

          {/* Options */}
          <Card className="rounded-[16px] border border-border bg-white p-6 space-y-4">
            <h2 className="font-display text-[17px] font-extrabold text-text">Options</h2>
            <div className="space-y-4 divide-y divide-border">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[13px] font-bold text-text">Must read</p>
                  <p className="text-[12px] text-text-muted">
                    Asks for &quot;Got it&quot; at clock-in. Never blocks clock-in.
                  </p>
                </div>
                <Switch checked={mustRead} onCheckedChange={setMustRead} />
              </div>

              <div className="pt-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[13px] font-bold text-text">Pin to the top</p>
                  <p className="text-[12px] text-text-muted">Until it is taken down</p>
                </div>
                <Switch checked={pinToTop} onCheckedChange={setPinToTop} />
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Live App Preview + Reach */}
        <div className="space-y-4">
          <Card className="rounded-[16px] border border-border bg-white p-5 space-y-3">
            <h3 className="font-display text-[17px] font-extrabold text-text">In the staff app</h3>
            <div className="rounded-[14px] bg-surface-brand p-4 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-bold text-text">
                  {title.trim() || "Diwali opening hours"}
                </p>
                {mustRead && (
                  <span className="shrink-0 rounded-full bg-warning-surface px-2 py-0.5 text-[10px] font-bold text-warning">
                    Must read
                  </span>
                )}
              </div>
              <p className="text-[11px] text-text-muted tnum">
                {whenMode === "SCHEDULE"
                  ? `${formatDayShort(day)} ${formatTime12(time)}`
                  : "Now"}
              </p>
              <p className="text-[12px] text-text-secondary line-clamp-3">
                {message.trim() ||
                  "From Fri 9 Oct to Sun 15 Nov, every store stays open until 11:30 pm on Fridays and Saturdays..."}
              </p>
            </div>
          </Card>

          <Card className="rounded-[16px] border border-border bg-white p-5 space-y-3">
            <h3 className="font-display text-[17px] font-extrabold text-text">Reach</h3>
            <div className="space-y-3 divide-y divide-border text-[12px]">
              <div>
                <p className="text-[13px] font-bold text-text tnum">{estimatedPeople} people</p>
                <p className="text-text-muted">
                  {storesCount} {storesCount === 1 ? "store" : "stores"} · {rolesSummary}
                </p>
              </div>
              <div className="pt-3">
                <p className="text-[13px] font-bold text-text">Push</p>
                <p className="text-text-muted tnum">
                  {whenMode === "SCHEDULE"
                    ? `${formatDayShort(day)} ${formatTime12(time)}`
                    : "Immediately on send"}
                </p>
              </div>
              <div className="pt-3">
                <p className="text-[13px] font-bold text-text">Off shift then</p>
                <p className="text-text-muted">Banner at their next clock-in</p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
