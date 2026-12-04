"use client";

import * as React from "react";
import { Check, Info, Loader2, Search, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import {
  StaffTrainingApi,
  errorText,
  type AudiencePayload,
  type TrainingModule,
  type TrainingPerson,
  type TrainingReach,
} from "@/lib/api/staff-training";

export interface AssignTrainingDrawerProps {
  open: boolean;
  modules: TrainingModule[];
  /** Preselects this module (from a row). */
  initialCode?: string | null;
  roles: Array<{ id: string; name: string; staffCount: number }>;
  stores: Array<{ id: string; name: string; staffCount: number }>;
  scopeLabel: string;
  today: string;
  onClose: () => void;
  onAssigned: (message: string) => void;
}

const REMIND = [
  { days: 1, label: "1 day before" },
  { days: 2, label: "2 days before" },
  { days: 7, label: "1 week before" },
  { days: 0, label: "Don't remind" },
];

function plusDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}

export function AssignTrainingDrawer({ open, modules, initialCode, roles, stores, scopeLabel, today, onClose, onAssigned }: AssignTrainingDrawerProps) {
  const [code, setCode] = React.useState("");
  const [target, setTarget] = React.useState<"ROLES" | "PEOPLE">("ROLES");
  const [roleIds, setRoleIds] = React.useState<string[]>([]);
  const [userIds, setUserIds] = React.useState<string[]>([]);
  const [storeId, setStoreId] = React.useState<string>("ALL");
  const [dueOn, setDueOn] = React.useState("");
  const [remind, setRemind] = React.useState(2);
  const [people, setPeople] = React.useState<TrainingPerson[]>([]);
  const [query, setQuery] = React.useState("");
  const [reach, setReach] = React.useState<TrainingReach | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const first = modules.find((m) => m.code === initialCode) ?? modules.find((m) => m.kind === "COURSE") ?? modules[0];
    setCode(first?.code ?? "");
    setTarget("ROLES");
    setRoleIds(first ? first.roles.filter((r) => r.requirement === "REQUIRED").map((r) => r.roleId) : []);
    setUserIds([]);
    setStoreId("ALL");
    setDueOn(plusDays(today, 7));
    setRemind(2);
    setQuery("");
    setErrorMsg(null);
    StaffTrainingApi.people()
      .then(setPeople)
      .catch(() => setPeople([]));
  }, [open, initialCode, modules, today]);

  const audience = React.useMemo<AudiencePayload | null>(() => {
    if (!code) return null;
    const scope = storeId === "ALL" ? { storeScope: "ALL" as const, storeIds: [] } : { storeScope: "CUSTOM" as const, storeIds: [storeId] };
    return target === "ROLES" ? { moduleCode: code, target, roleIds, ...scope } : { moduleCode: code, target, userIds, storeScope: "ALL" };
  }, [code, target, roleIds, userIds, storeId]);

  // How many it reaches, from the server: same rules as assigning.
  React.useEffect(() => {
    if (!open || !audience) return;
    if ((audience.target === "ROLES" && !audience.roleIds?.length) || (audience.target === "PEOPLE" && !audience.userIds?.length)) {
      setReach({ people: 0, alreadyDone: 0, willGet: 0, stores: 0 });
      return;
    }
    let live = true;
    const t = setTimeout(() => {
      StaffTrainingApi.reach(audience)
        .then((r) => live && setReach(r))
        .catch(() => live && setReach(null));
    }, 200);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [open, audience]);

  if (!open) return null;

  const active = modules.find((m) => m.code === code) ?? null;
  const willGet = reach?.willGet ?? 0;
  const shownPeople = people.filter((p) => {
    const q = query.trim().toLowerCase();
    return !q || p.name.toLowerCase().includes(q) || p.store.toLowerCase().includes(q) || p.role.toLowerCase().includes(q);
  });

  const toggle = (list: string[], id: string, set: (v: string[]) => void) => set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const submit = async () => {
    if (!audience || !active) return;
    if (!dueOn || dueOn < today) return setErrorMsg("Pick a due date from today on.");
    setSaving(true);
    setErrorMsg(null);
    try {
      const r = await StaffTrainingApi.assign({ ...audience, dueOn, remindDaysBefore: remind });
      const extra = r.alreadyHad ? ` · ${r.alreadyHad} already had it` : "";
      onAssigned(
        target === "ROLES"
          ? `Assigned "${active.name}" to ${r.assigned} ${r.assigned === 1 ? "person" : "people"}${extra}. New joiners with these roles get it too.`
          : `Assigned "${active.name}" to ${r.assigned} ${r.assigned === 1 ? "person" : "people"}${extra}.`,
      );
    } catch (err) {
      setErrorMsg(errorText(err, "Could not assign it."));
    } finally {
      setSaving(false);
    }
  };

  const chip = (on: boolean) =>
    cn(
      "inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-bold transition-colors cursor-pointer",
      on ? "border-surface-inverse bg-surface-inverse text-white" : "border-border-input bg-white text-text hover:bg-background-subtle",
    );
  const radio = (on: boolean) =>
    cn(
      "w-full rounded-[12px] border p-4 text-left flex items-start gap-3 transition-colors cursor-pointer",
      on ? "border-primary bg-surface-brand/40" : "border-border bg-white hover:bg-background-subtle",
    );
  const dot = (on: boolean) => (
    <span className={cn("mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0", on ? "border-primary" : "border-border-input")}>
      {on && <span className="h-2 w-2 rounded-full bg-primary" />}
    </span>
  );
  const select = "h-10 w-full rounded-[10px] border border-border-input bg-white px-3 text-[13px] font-medium text-text outline-none cursor-pointer";

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-[#0F2340]/35 backdrop-blur-[1px]" onClick={onClose} aria-hidden="true" />
      <aside role="dialog" aria-modal="true" className="relative z-10 flex h-full w-full max-w-[460px] flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-border px-6 pt-6 pb-4">
          <div>
            <h2 className="font-display text-[20px] font-extrabold text-text">Assign training</h2>
            <p className="mt-0.5 text-[12px] text-text-muted">{active ? [active.name, active.subtitle].filter(Boolean).join(" · ") : "Pick a course"}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close assign training drawer"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-text-secondary hover:bg-background-subtle cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {errorMsg && <div className="rounded-[10px] bg-error-surface px-3.5 py-2.5 text-[12px] text-error">{errorMsg}</div>}

          <div className="space-y-1.5">
            <label className="block text-[12px] font-bold text-text">Course or certification</label>
            <select value={code} onChange={(e) => setCode(e.target.value)} className={select}>
              {modules.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5">
            <label className="block text-[12px] font-bold text-text">Who</label>
            <button type="button" onClick={() => setTarget("ROLES")} className={radio(target === "ROLES")}>
              {dot(target === "ROLES")}
              <div>
                <p className="text-[13px] font-bold text-text">By role</p>
                <p className="text-[12px] text-text-muted">Everyone with these roles, and new people who join with them</p>
              </div>
            </button>
            <button type="button" onClick={() => setTarget("PEOPLE")} className={radio(target === "PEOPLE")}>
              {dot(target === "PEOPLE")}
              <div>
                <p className="text-[13px] font-bold text-text">Pick people</p>
              </div>
            </button>

            {target === "ROLES" ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {roles.map((r) => (
                  <button key={r.id} type="button" onClick={() => toggle(roleIds, r.id, setRoleIds)} className={chip(roleIds.includes(r.id))}>
                    {roleIds.includes(r.id) && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                    <span>{r.name}</span>
                    <span className="font-semibold opacity-70 tnum">{r.staffCount}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-2 pt-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search by name, role or store"
                    className="h-9 w-full rounded-[10px] border border-border-input pl-9 pr-3 text-[13px] outline-none focus:border-focus"
                  />
                </div>
                <div className="max-h-[260px] overflow-y-auto divide-y divide-border rounded-[10px] border border-border">
                  {shownPeople.length === 0 ? (
                    <p className="px-3 py-3 text-[12px] text-text-muted">Nobody found at {scopeLabel}.</p>
                  ) : (
                    shownPeople.map((p) => {
                      const on = userIds.includes(p.id);
                      return (
                        <button key={p.id} type="button" onClick={() => toggle(userIds, p.id, setUserIds)} className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-background-subtle cursor-pointer">
                          <span className={cn("h-4 w-4 rounded border flex items-center justify-center shrink-0", on ? "bg-surface-inverse border-surface-inverse" : "border-border-input")}>
                            {on && <Check className="h-3 w-3 text-white stroke-[3]" />}
                          </span>
                          <span className="flex-1 min-w-0">
                            <span className="block text-[13px] font-bold text-text truncate">{p.name}</span>
                            <span className="block text-[11px] text-text-muted truncate">
                              {p.role} · {p.store}
                            </span>
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {target === "ROLES" && stores.length > 1 && (
            <div className="space-y-1.5">
              <label className="block text-[12px] font-bold text-text">Stores</label>
              <select value={storeId} onChange={(e) => setStoreId(e.target.value)} className={select}>
                <option value="ALL">
                  {scopeLabel === "All stores" ? `All ${stores.length} stores` : scopeLabel}
                </option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-[12px] font-bold text-text">Due by</label>
              <input
                type="date"
                value={dueOn}
                min={today}
                onChange={(e) => setDueOn(e.target.value)}
                className="h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus tnum"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[12px] font-bold text-text">Remind</label>
              <select value={remind} onChange={(e) => setRemind(Number(e.target.value))} className={select}>
                {REMIND.map((r) => (
                  <option key={r.days} value={r.days}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-[14px] border border-info/20 bg-info-surface p-4">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" />
            <div>
              <p className="text-[13px] font-bold text-text tnum">
                Goes to {willGet} {willGet === 1 ? "person" : "people"}
              </p>
              <p className="mt-0.5 text-[12px] text-text-secondary tnum">
                {reach
                  ? target === "ROLES"
                    ? `${reach.people} have these roles · ${reach.alreadyDone} already done it.`
                    : `${reach.people} picked · ${reach.alreadyDone} already done it.`
                  : "Working it out…"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 border-t border-border px-6 py-4 bg-white">
          <Button type="button" variant="workspace" onClick={onClose} className="flex-1 h-10">
            Cancel
          </Button>
          <Button type="button" variant="default" disabled={saving || willGet === 0 || !active} onClick={submit} className="flex-1 h-10 gap-1.5">
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            <span>Assign to {willGet}</span>
          </Button>
        </div>
      </aside>
    </div>
  );
}
