"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Calendar,
  Check,
  Clock,
  FlaskConical,
  Gift,
  Info,
  Pin,
  Send,
  ShieldCheck,
  Tag,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { StaffTabBar } from "@/components/staff/staff-header-and-tabs";
import {
  StaffAnnouncementsApi,
  errorText,
  type AnnouncementItem,
  type AnnouncementKind,
  type AnnouncementPayload,
  type AnnouncementReach,
  type AnnouncementsDashboardData,
  type SendMode,
} from "@/lib/api/staff-announcements";
import { cn } from "@/lib/utils/cn";

const TITLE_MAX = 120;
const BODY_MAX = 2000;

/** The icon each type gets in the staff app. */
const KIND_ICON: Record<AnnouncementKind, LucideIcon> = {
  GENERAL: Info,
  MENU: Tag,
  LAB: FlaskConical,
  PROMO: Gift,
  SAFETY: ShieldCheck,
  PEOPLE: Users,
  OPS: Clock,
};

/** YYYY-MM-DD in [timeZone], [days] from now. */
function dayIn(timeZone: string, days = 0): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(Date.now() + days * 86_400_000),
  );
}

function formatDayShort(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
}

function formatTime12(t: string) {
  const [hh, mm] = t.split(":").map(Number);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return t;
  return `${hh % 12 || 12}:${String(mm).padStart(2, "0")} ${hh >= 12 ? "pm" : "am"}`;
}

export function NewAnnouncementView() {
  const router = useRouter();
  const params = useSearchParams();
  const editId = params.get("id");

  const [ref, setRef] = React.useState<AnnouncementsDashboardData | null>(null);
  const [existing, setExisting] = React.useState<AnnouncementItem | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [title, setTitle] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [kind, setKind] = React.useState<AnnouncementKind>("GENERAL");
  const [authorLabel, setAuthorLabel] = React.useState("");
  const [storeScope, setStoreScope] = React.useState<"ALL" | "CUSTOM">("ALL");
  const [selectedStoreIds, setSelectedStoreIds] = React.useState<string[]>([]);
  const [roleIds, setRoleIds] = React.useState<string[]>([]);
  const [whenMode, setWhenMode] = React.useState<SendMode>("NOW");
  const [day, setDay] = React.useState("");
  const [time, setTime] = React.useState("09:00");
  const [takeDownDay, setTakeDownDay] = React.useState("");
  const [mustRead, setMustRead] = React.useState(false);
  const [pinToTop, setPinToTop] = React.useState(false);
  const [pushEnabled, setPushEnabled] = React.useState(true);
  const [reach, setReach] = React.useState<AnnouncementReach | null>(null);
  const [saving, setSaving] = React.useState<"DRAFT" | "PUBLISH" | "DELETE" | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const timeZone = ref?.timeZone ?? "Asia/Kolkata";
  const isLive = existing?.status === "LIVE";

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [dash, item] = await Promise.all([
          StaffAnnouncementsApi.getDashboard(),
          editId ? StaffAnnouncementsApi.getById(editId) : Promise.resolve(null),
        ]);
        if (cancelled) return;
        setRef(dash);
        setDay(dayIn(dash.timeZone, 1));
        if (!dash.canReachAll) {
          setStoreScope("CUSTOM");
          if (dash.stores.length === 1) setSelectedStoreIds([dash.stores[0].id]);
        }
        if (item) {
          setExisting(item);
          setTitle(item.title);
          setMessage(item.body);
          setKind(item.kind);
          setAuthorLabel(item.authorLabel ?? "");
          setStoreScope(item.storeScope);
          setSelectedStoreIds(item.storeIds);
          setRoleIds(item.roleIds);
          setWhenMode(item.sendMode);
          if (item.scheduledDay) setDay(item.scheduledDay);
          if (item.scheduledTime) setTime(item.scheduledTime);
          setTakeDownDay(item.takeDownDay ?? "");
          setMustRead(item.mustRead);
          setPinToTop(item.pinned);
          setPushEnabled(item.pushEnabled);
        }
      } catch (err) {
        if (!cancelled) setErrorMsg(errorText(err, "Couldn't load the announcement."));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [editId]);

  // Reach follows the choice of stores and roles.
  const storeKey = selectedStoreIds.join(",");
  const roleKey = roleIds.join(",");
  React.useEffect(() => {
    if (!ref || (storeScope === "CUSTOM" && !storeKey)) return;
    let cancelled = false;
    const t = setTimeout(() => {
      StaffAnnouncementsApi.reach({
        storeScope,
        storeIds: storeScope === "CUSTOM" ? storeKey.split(",") : [],
        roleIds: roleKey ? roleKey.split(",") : [],
      })
        .then((r) => !cancelled && setReach(r))
        .catch(() => !cancelled && setReach(null));
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [ref, storeScope, storeKey, roleKey]);

  const toggleRole = (id: string | null) => {
    if (id === null) return setRoleIds([]);
    setRoleIds((prev) => (prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]));
  };

  const toggleStore = (id: string) => {
    setSelectedStoreIds((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
    setErrorMsg(null);
  };

  const handleSubmit = async (mode: "DRAFT" | "PUBLISH") => {
    if (title.trim().length < 2) {
      setErrorMsg("Enter an announcement title.");
      return;
    }
    if (storeScope === "CUSTOM" && !selectedStoreIds.length) {
      setErrorMsg("Pick at least one store.");
      return;
    }
    if (mode === "PUBLISH" && whenMode === "SCHEDULE" && !isLive && (!day || !time)) {
      setErrorMsg("Pick the day and time to send it.");
      return;
    }
    const payload: AnnouncementPayload = {
      title: title.trim(),
      body: message.trim(),
      kind,
      authorLabel: authorLabel.trim() || null,
      storeScope,
      storeIds: storeScope === "CUSTOM" ? selectedStoreIds : [],
      roleIds,
      sendMode: whenMode,
      scheduledDay: whenMode === "SCHEDULE" ? day : null,
      scheduledTime: whenMode === "SCHEDULE" ? time : null,
      takeDownDay: takeDownDay || null,
      mustRead,
      pinned: pinToTop,
      pushEnabled,
      action: mode,
    };
    setSaving(mode);
    setErrorMsg(null);
    try {
      if (existing) {
        // A live one keeps its send time; only the rest is sent.
        const { title: t, body, kind: k, authorLabel: from, storeScope: scope, storeIds, roleIds: roles, takeDownDay: down } = payload;
        const liveChanges = { title: t, body, kind: k, authorLabel: from, storeScope: scope, storeIds, roleIds: roles, takeDownDay: down, mustRead, pinned: pinToTop, pushEnabled };
        await StaffAnnouncementsApi.update(existing.id, isLive ? liveChanges : payload);
      } else {
        await StaffAnnouncementsApi.create(payload);
      }
      router.push("/staff/announcements");
    } catch (err) {
      setErrorMsg(errorText(err));
      setSaving(null);
    }
  };

  const handleDelete = async () => {
    if (!existing || !window.confirm(`Delete "${existing.title}"? This can't be undone.`)) return;
    setSaving("DELETE");
    try {
      await StaffAnnouncementsApi.remove(existing.id);
      router.push("/staff/announcements");
    } catch (err) {
      setErrorMsg(errorText(err));
      setSaving(null);
    }
  };

  const shownReach: AnnouncementReach | null =
    storeScope === "CUSTOM" && !selectedStoreIds.length
      ? { people: 0, peopleLabel: "0 people", stores: 0, storesWithStaff: 0, detail: "Pick stores" }
      : reach;
  const readOnly = existing ? !existing.canEdit : false;
  const sendLabel = isLive ? "Save changes" : whenMode === "SCHEDULE" ? "Schedule" : "Send now";
  const KindIcon = KIND_ICON[kind];
  const pushWhen = isLive
    ? `Went out ${existing?.sentLabel?.toLowerCase() ?? ""}`
    : whenMode === "SCHEDULE"
      ? `${formatDayShort(day)} ${formatTime12(time)}`
      : "Immediately on send";
  const roleChips = ref?.roles ?? [];

  if (loading) {
    return (
      <div className="flex flex-col gap-6 w-full max-w-[1136px] mx-auto pb-10">
        <Skeleton className="h-16 w-1/2 rounded-[12px]" />
        <Skeleton className="h-[600px] w-full rounded-[16px]" />
      </div>
    );
  }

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
            {editId ? (isLive ? "Edit live announcement" : "Edit announcement") : "New announcement"}
          </h1>
        </div>

        {!readOnly && (
          <div className="flex items-center gap-2">
            {existing && !isLive && (
              <Button type="button" variant="workspace" size="compact" disabled={saving !== null} onClick={() => void handleDelete()}>
                {saving === "DELETE" ? "Deleting…" : "Delete"}
              </Button>
            )}
            {!isLive && (
              <Button
                type="button"
                variant="workspace"
                size="compact"
                disabled={saving !== null}
                onClick={() => void handleSubmit("DRAFT")}
              >
                {saving === "DRAFT" ? "Saving…" : existing?.status === "SCHEDULED" ? "Unschedule to draft" : "Save draft"}
              </Button>
            )}
            <Button
              type="button"
              variant="default"
              size="compact"
              disabled={saving !== null}
              onClick={() => void handleSubmit("PUBLISH")}
              className="gap-1.5"
            >
              {whenMode === "SCHEDULE" && !isLive ? <Calendar className="h-3.5 w-3.5" /> : <Send className="h-3.5 w-3.5" />}
              <span>{saving === "PUBLISH" ? "Saving…" : sendLabel}</span>
            </Button>
          </div>
        )}
      </div>

      <StaffTabBar active="announcements" />

      {errorMsg && (
        <div className="rounded-[12px] bg-error-surface px-4 py-2.5 text-[13px] font-medium text-error">{errorMsg}</div>
      )}
      {readOnly && (
        <div className="rounded-[12px] bg-background-subtle px-4 py-2.5 text-[13px] font-medium text-text-secondary">
          {existing?.status === "ENDED" ? "This announcement has ended." : "You can view this announcement but not change it."}
        </div>
      )}
      {isLive && (
        <div className="rounded-[12px] bg-info-surface px-4 py-2.5 text-[13px] font-medium text-info">
          This is in the staff app now. Changes show straight away; new people you add get it (and a push if it is on).
        </div>
      )}

      <fieldset disabled={readOnly || saving !== null} className="contents">
        {/* 2-Column Layout matching A148.1 */}
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* Left Column */}
          <div className="space-y-4">
            {/* Message */}
            <Card className="rounded-[16px] border border-border bg-white p-6 space-y-4">
              <h2 className="font-display text-[17px] font-extrabold text-text">Message</h2>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="ann-title" className="block text-[12px] font-bold text-text">
                    Title
                  </label>
                  <span className="text-[11px] text-text-muted tnum">
                    {title.length}/{TITLE_MAX}
                  </span>
                </div>
                <input
                  id="ann-title"
                  type="text"
                  value={title}
                  maxLength={TITLE_MAX}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="Diwali opening hours"
                  className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="ann-body" className="block text-[12px] font-bold text-text">
                    Message
                  </label>
                  <span className="text-[11px] text-text-muted tnum">
                    {message.length}/{BODY_MAX}
                  </span>
                </div>
                <textarea
                  id="ann-body"
                  rows={5}
                  value={message}
                  maxLength={BODY_MAX}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="From Fri 9 Oct to Sun 15 Nov, every store stays open until 11:30 pm on Fridays and Saturdays. Closing checklists and rota move with it."
                  className="w-full rounded-[10px] border border-border-input p-3 text-[13px] text-text outline-none focus:border-focus resize-y"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_200px] gap-3">
                <div className="space-y-1.5">
                  <span className="block text-[12px] font-bold text-text">Type</span>
                  <div className="flex flex-wrap gap-2">
                    {(ref?.kinds ?? []).map((k) => {
                      const Icon = KIND_ICON[k.id];
                      const active = kind === k.id;
                      return (
                        <button
                          key={k.id}
                          type="button"
                          onClick={() => setKind(k.id)}
                          className={cn(
                            "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12px] font-bold cursor-pointer",
                            active
                              ? "border-surface-inverse bg-surface-inverse text-white"
                              : "border-border-input bg-white text-text hover:bg-background-subtle",
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{k.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="ann-from" className="block text-[12px] font-bold text-text">
                    From team <span className="font-medium text-text-muted">(optional)</span>
                  </label>
                  <input
                    id="ann-from"
                    type="text"
                    value={authorLabel}
                    maxLength={60}
                    onChange={(e) => setAuthorLabel(e.target.value)}
                    placeholder="Marketing"
                    className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus"
                  />
                </div>
              </div>
            </Card>

            {/* Who gets it */}
            <Card className="rounded-[16px] border border-border bg-white p-6 space-y-4">
              <h2 className="font-display text-[17px] font-extrabold text-text">Who gets it</h2>
              <div className="space-y-2.5">
                {ref?.canReachAll && (
                  <Choice active={storeScope === "ALL"} onClick={() => setStoreScope("ALL")}>
                    <p className="text-[13px] font-bold text-text">All stores</p>
                    <p className="text-[12px] text-text-muted tnum">
                      {ref.totalStores} {ref.totalStores === 1 ? "store" : "stores"} · {ref.totalStaff} people
                    </p>
                  </Choice>
                )}
                <Choice active={storeScope === "CUSTOM"} onClick={() => setStoreScope("CUSTOM")}>
                  <p className="text-[13px] font-bold text-text">Choose stores</p>
                  {storeScope === "CUSTOM" && selectedStoreIds.length > 0 && (
                    <p className="text-[12px] text-text-muted tnum">{selectedStoreIds.length} picked</p>
                  )}
                </Choice>

                {storeScope === "CUSTOM" && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {(ref?.stores ?? []).map((s) => {
                      const active = selectedStoreIds.includes(s.id);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => toggleStore(s.id)}
                          className={cn(
                            "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12px] font-bold cursor-pointer",
                            active
                              ? "border-surface-inverse bg-surface-inverse text-white"
                              : "border-border-input bg-white text-text",
                          )}
                        >
                          {active && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                          <span>{s.name}</span>
                          <span className={cn("tnum", active ? "text-white/70" : "text-text-muted")}>{s.staffCount}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-1">
                <span className="block text-[12px] font-bold text-text">Roles</span>
                <div className="flex flex-wrap gap-2">
                  <RoleChip active={roleIds.length === 0} label="Everyone" onClick={() => toggleRole(null)} />
                  {roleChips.map((r) => (
                    <RoleChip
                      key={r.id}
                      active={roleIds.includes(r.id)}
                      label={r.label.endsWith("s") || /kitchen/i.test(r.label) ? r.label : `${r.label}s`}
                      onClick={() => toggleRole(r.id)}
                    />
                  ))}
                </div>
              </div>
            </Card>

            {/* When */}
            <Card className="rounded-[16px] border border-border bg-white p-6 space-y-4">
              <h2 className="font-display text-[17px] font-extrabold text-text">When</h2>
              {isLive ? (
                <p className="text-[13px] text-text-secondary">
                  Went out <span className="font-bold text-text">{existing?.sentLabel}</span>. The send time can&apos;t change now.
                </p>
              ) : (
                <div className="space-y-2.5">
                  <Choice active={whenMode === "NOW"} onClick={() => setWhenMode("NOW")} center>
                    <span className="text-[13px] font-bold text-text">Send now</span>
                  </Choice>
                  <Choice active={whenMode === "SCHEDULE"} onClick={() => setWhenMode("SCHEDULE")} center>
                    <span className="text-[13px] font-bold text-text">Schedule</span>
                  </Choice>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
                {whenMode === "SCHEDULE" && !isLive && (
                  <>
                    <DateField label="Day" type="date" value={day} min={dayIn(timeZone)} onChange={setDay} />
                    <DateField label="Time" type="time" value={time} onChange={setTime} />
                  </>
                )}
                <div className="space-y-1.5">
                  <label htmlFor="ann-takedown" className="block text-[12px] font-bold text-text">
                    Take down {whenMode === "NOW" || isLive ? <span className="font-medium text-text-muted">(optional)</span> : null}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="ann-takedown"
                      type="date"
                      value={takeDownDay}
                      min={whenMode === "SCHEDULE" && !isLive ? day : dayIn(timeZone)}
                      onChange={(e) => setTakeDownDay(e.target.value)}
                      className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus tnum"
                    />
                    {takeDownDay && (
                      <button type="button" className="text-[12px] font-bold text-primary cursor-pointer" onClick={() => setTakeDownDay("")}>
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-text-muted">
                Times are {timeZone.replace("_", " ")}. It comes down at the end of the take-down day; without one it stays up until you take it down.
              </p>
            </Card>

            {/* Options */}
            <Card className="rounded-[16px] border border-border bg-white p-6 space-y-4">
              <h2 className="font-display text-[17px] font-extrabold text-text">Options</h2>
              <div className="space-y-4 divide-y divide-border">
                <OptionRow title="Must read" note={'Asks for "Got it" at clock-in. Never blocks clock-in.'} checked={mustRead} onChange={setMustRead} />
                <OptionRow title="Pin to the top" note="Until it is taken down" checked={pinToTop} onChange={setPinToTop} />
                <OptionRow
                  title="Push notification"
                  note={isLive ? "To people added to the audience from now on" : "To everyone it reaches, when it goes out"}
                  checked={pushEnabled}
                  onChange={setPushEnabled}
                />
              </div>
            </Card>
          </div>

          {/* Right Column: Live App Preview + Reach */}
          <div className="space-y-4 lg:sticky lg:top-4">
            <Card className="rounded-[16px] border border-border bg-white p-5 space-y-3">
              <h3 className="font-display text-[17px] font-extrabold text-text">In the staff app</h3>
              <div className="rounded-[14px] bg-surface-brand p-4 flex gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/70 text-text">
                  <KindIcon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[13px] font-bold text-text break-words">
                      {pinToTop && <Pin className="mr-1 inline h-3 w-3 text-primary" />}
                      {title.trim() || "Diwali opening hours"}
                    </p>
                    {mustRead && (
                      <span className="shrink-0 rounded-full bg-warning-surface px-2 py-0.5 text-[10px] font-bold text-warning">
                        Must read
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-text-muted tnum">{isLive ? existing?.sentLabel : whenMode === "SCHEDULE" ? `${formatDayShort(day)} ${formatTime12(time)}` : "Now"}</p>
                  <p className="text-[12px] text-text-secondary line-clamp-3 whitespace-pre-line">
                    {message.trim() || "From Fri 9 Oct to Sun 15 Nov, every store stays open until 11:30 pm on Fridays and Saturdays..."}
                  </p>
                  {mustRead && (
                    <span className="inline-flex mt-1 rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-white">Got it</span>
                  )}
                </div>
              </div>
            </Card>

            <Card className="rounded-[16px] border border-border bg-white p-5 space-y-3">
              <h3 className="font-display text-[17px] font-extrabold text-text">Reach</h3>
              <div className="space-y-3 divide-y divide-border text-[12px]">
                <div>
                  <p className="text-[13px] font-bold text-text tnum">{shownReach ? shownReach.peopleLabel : "—"}</p>
                  <p className="text-text-muted">{shownReach?.detail ?? "Working it out…"}</p>
                  {shownReach && shownReach.people === 0 && (
                    <p className="mt-1 font-medium text-warning">Nobody matches yet. People who join these stores and roles get it while it is up.</p>
                  )}
                </div>
                <div className="pt-3">
                  <p className="text-[13px] font-bold text-text">Push</p>
                  <p className="text-text-muted tnum">{pushEnabled ? pushWhen : "Off — it shows in the app only"}</p>
                </div>
                <div className="pt-3">
                  <p className="text-[13px] font-bold text-text">Off shift then</p>
                  <p className="text-text-muted">{mustRead ? "Asked for “Got it” at their next clock-in" : "Shows as new at their next clock-in"}</p>
                </div>
                {existing && existing.deliveredCount > 0 && (
                  <div className="pt-3">
                    <p className="text-[13px] font-bold text-text tnum">
                      {existing.readCount} of {existing.deliveredCount} read
                    </p>
                    <p className="text-text-muted tnum">{existing.mustRead ? `${existing.gotItCount} said “Got it”` : `${existing.readPct ?? 0}% read`}</p>
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      </fieldset>
    </div>
  );
}

function Choice({ active, onClick, center, children }: { active: boolean; onClick: () => void; center?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full rounded-[12px] border p-4 text-left flex gap-3 transition-colors cursor-pointer",
        center ? "items-center" : "items-start",
        active ? "border-primary bg-surface-brand/40" : "border-border bg-white hover:bg-background-subtle",
      )}
    >
      <span
        className={cn(
          "h-4 w-4 rounded-full border flex items-center justify-center shrink-0",
          !center && "mt-0.5",
          active ? "border-primary" : "border-border-input",
        )}
      >
        {active && <span className="h-2 w-2 rounded-full bg-primary" />}
      </span>
      <div>{children}</div>
    </button>
  );
}

function RoleChip({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-bold transition-colors cursor-pointer",
        active ? "border-surface-inverse bg-surface-inverse text-white" : "border-border-input bg-white text-text hover:bg-background-subtle",
      )}
    >
      {active && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
      <span>{label}</span>
    </button>
  );
}

function DateField({
  label,
  type,
  value,
  min,
  onChange,
}: {
  label: string;
  type: "date" | "time";
  value: string;
  min?: string;
  onChange: (v: string) => void;
}) {
  const id = `ann-${label.toLowerCase()}`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[12px] font-bold text-text">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        min={min}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus tnum"
      />
    </div>
  );
}

function OptionRow({ title, note, checked, onChange }: { title: string; note: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 pt-4 first:pt-0">
      <div>
        <p className="text-[13px] font-bold text-text">{title}</p>
        <p className="text-[12px] text-text-muted">{note}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={title} />
    </div>
  );
}
