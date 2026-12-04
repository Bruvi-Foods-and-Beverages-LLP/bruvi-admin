"use client";

import * as React from "react";
import { Archive, Check, CheckCircle2, Loader2, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";
import {
  StaffTrainingApi,
  errorText,
  type Delivery,
  type ExpiryAction,
  type FeePaidBy,
  type ModuleKind,
  type ModulePayload,
  type QuizQuestion,
  type Requirement,
  type TrainingModule,
} from "@/lib/api/staff-training";

const REMINDER_DAYS = [60, 30, 14, 7, 3, 1];

const KINDS: Array<{ id: ModuleKind; label: string }> = [
  { id: "LEGAL", label: "Legal" },
  { id: "BRAND", label: "Brand" },
  { id: "COURSE", label: "Course" },
];

const DELIVERIES: Array<{ id: Delivery; label: string }> = [
  { id: "EXTERNAL", label: "External course" },
  { id: "IN_APP", label: "In the staff app" },
  { id: "IN_STORE", label: "In store" },
  { id: "SIGN_OFF", label: "In store sign-off" },
];

const EXPIRY: Array<{ id: ExpiryAction; title: string; detail: string }> = [
  { id: "WARN_ONLY", title: "Warn only", detail: "Shown on their profile and to the store manager" },
  { id: "BLOCK_SHIFTS", title: "Block shifts", detail: "They can't clock in until it's renewed (after the days of grace)." },
  { id: "NONE", title: "Nothing", detail: "Reminders only" },
];

interface FormState {
  name: string;
  subtitle: string;
  kind: ModuleKind;
  provider: string;
  delivery: Delivery;
  feePaidBy: FeePaidBy;
  duration: string;
  validMonths: string;
  everyone: boolean;
  roles: Record<string, Requirement>;
  reminders: number[];
  expiryAction: ExpiryAction;
  graceDays: string;
  managerChecksCert: boolean;
  purpose: string;
  lesson: string;
  contentUrl: string;
  passMark: string;
  dueOffsetDays: string;
  questions: QuizQuestion[];
}

const EMPTY: FormState = {
  name: "",
  subtitle: "",
  kind: "BRAND",
  provider: "BRUVI",
  delivery: "IN_STORE",
  feePaidBy: "BRUVI",
  duration: "",
  validMonths: "",
  everyone: false,
  roles: {},
  reminders: [30, 14],
  expiryAction: "NONE",
  graceDays: "0",
  managerChecksCert: false,
  purpose: "",
  lesson: "",
  contentUrl: "",
  passMark: "80",
  dueOffsetDays: "14",
  questions: [],
};

export interface EditCertificationDrawerProps {
  open: boolean;
  /** The code to edit; null adds one. */
  moduleCode: string | null;
  roles: Array<{ id: string; name: string; staffCount: number }>;
  canEdit: boolean;
  onClose: () => void;
  onSaved: (module: TrainingModule, created: boolean) => void;
  onArchived: (name: string) => void;
}

export function EditCertificationDrawer({ open, moduleCode, roles, canEdit, onClose, onSaved, onArchived }: EditCertificationDrawerProps) {
  const [form, setForm] = React.useState<FormState>(EMPTY);
  const [original, setOriginal] = React.useState<TrainingModule | null>(null);
  const [quizDirty, setQuizDirty] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setQuizDirty(false);
    if (!moduleCode) {
      setOriginal(null);
      setForm(EMPTY);
      return;
    }
    let live = true;
    setLoading(true);
    StaffTrainingApi.getModule(moduleCode)
      .then((m) => {
        if (!live) return;
        setOriginal(m);
        setForm({
          name: m.name,
          subtitle: m.subtitle,
          kind: m.kind,
          provider: m.provider,
          delivery: m.delivery,
          feePaidBy: m.feePaidBy,
          duration: m.durationMinutes ? String(m.durationMinutes) : "",
          validMonths: m.validMonths ? String(m.validMonths) : "",
          everyone: m.audience === "ALL",
          roles: Object.fromEntries(m.roles.map((r) => [r.roleId, r.requirement])),
          reminders: m.reminders,
          expiryAction: m.expiryAction,
          graceDays: String(m.graceDays),
          managerChecksCert: m.managerChecksCert,
          purpose: m.purpose,
          lesson: m.lesson ?? "",
          contentUrl: m.contentUrl ?? "",
          passMark: String(m.passMark),
          dueOffsetDays: String(m.dueOffsetDays),
          questions: m.questions,
        });
      })
      .catch((err) => live && setErrorMsg(errorText(err, "Could not load it.")))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [open, moduleCode]);

  if (!open) return null;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const readOnly = !canEdit;
  const expires = form.validMonths.trim() !== "";
  const inApp = form.delivery === "IN_APP";

  /** Tapping a role goes: not needed → required → optional → not needed. */
  const cycleRole = (id: string) =>
    setForm((f) => {
      const next = { ...f.roles };
      const now = next[id];
      if (!now) next[id] = "REQUIRED";
      else if (now === "REQUIRED") next[id] = "OPTIONAL";
      else delete next[id];
      return { ...f, roles: next };
    });

  const toggleReminder = (d: number) =>
    set("reminders", form.reminders.includes(d) ? form.reminders.filter((x) => x !== d) : [...form.reminders, d].sort((a, b) => b - a));

  const setQuestions = (questions: QuizQuestion[]) => {
    setQuizDirty(true);
    set("questions", questions);
  };

  const num = (v: string) => (v.trim() === "" ? null : Number(v));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;
    if (form.name.trim().length < 2) return setErrorMsg("Enter a name.");
    if (expires && !(Number(form.validMonths) >= 1)) return setErrorMsg("Valid for is a number of months.");
    if (inApp && quizDirty && form.questions.some((q) => q.prompt.trim().length < 3 || q.options.filter((o) => o.trim()).length < 2)) {
      return setErrorMsg("Each question needs a prompt and at least two answers.");
    }
    const payload: ModulePayload = {
      name: form.name.trim(),
      subtitle: form.subtitle.trim(),
      kind: form.kind,
      provider: form.provider.trim() || "BRUVI",
      delivery: form.delivery,
      feePaidBy: form.feePaidBy,
      durationMinutes: num(form.duration),
      validMonths: num(form.validMonths),
      audience: form.everyone ? "ALL" : "ROLES",
      roles: Object.entries(form.roles).map(([roleId, requirement]) => ({ roleId, requirement })),
      reminders: expires ? form.reminders : [],
      expiryAction: expires ? form.expiryAction : "NONE",
      graceDays: Number(form.graceDays) || 0,
      managerChecksCert: form.managerChecksCert,
      purpose: form.purpose.trim(),
      lesson: inApp ? form.lesson.trim() || null : null,
      contentUrl: form.contentUrl.trim() || null,
      passMark: Number(form.passMark) || 80,
      dueOffsetDays: Number(form.dueOffsetDays) || 0,
    };
    setSaving(true);
    setErrorMsg(null);
    try {
      let saved = original ? await StaffTrainingApi.updateModule(original.code, payload) : await StaffTrainingApi.createModule(payload);
      if (inApp && quizDirty) {
        saved = await StaffTrainingApi.saveQuiz(
          saved.code,
          form.questions.map((q) => {
            const options = q.options.map((o) => o.trim()).filter(Boolean);
            return { prompt: q.prompt.trim(), options, correctIndex: Math.min(q.correctIndex, options.length - 1) };
          }),
        );
      }
      onSaved(saved, !original);
    } catch (err) {
      setErrorMsg(errorText(err, "Could not save it."));
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async () => {
    if (!original || readOnly) return;
    if (!window.confirm(`Archive "${original.name}"? People keep their certificates; open assignments are taken back.`)) return;
    setSaving(true);
    try {
      await StaffTrainingApi.archiveModule(original.code);
      onArchived(original.name);
    } catch (err) {
      setErrorMsg(errorText(err, "Could not archive it."));
    } finally {
      setSaving(false);
    }
  };

  const input = "h-10 w-full rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus disabled:bg-background-subtle";
  const select = cn(input, "bg-white font-medium cursor-pointer");
  const chip = (active: boolean) =>
    cn(
      "inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-bold transition-colors",
      readOnly ? "cursor-default" : "cursor-pointer",
      active ? "border-surface-inverse bg-surface-inverse text-white" : "border-border-input bg-white text-text hover:bg-background-subtle",
    );

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-[#0F2340]/35 backdrop-blur-[1px]" onClick={onClose} aria-hidden="true" />
      <aside role="dialog" aria-modal="true" className="relative z-10 flex h-full w-full max-w-[460px] flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-border px-6 pt-6 pb-4">
          <div>
            <h2 className="font-display text-[20px] font-extrabold text-text">{original ? original.name : "Add certification"}</h2>
            <p className="mt-0.5 text-[12px] text-text-muted">
              {original
                ? `${original.kindLabel} · ${original.provider} · ${original.stats.holding} ${original.stats.holding === 1 ? "person holds" : "people hold"} it`
                : "Validity, who needs it and what happens when it expires"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close certification drawer"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-text-secondary hover:bg-background-subtle cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <fieldset disabled={readOnly || saving} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {errorMsg && <div className="rounded-[10px] bg-error-surface px-3.5 py-2.5 text-[12px] text-error">{errorMsg}</div>}
            {readOnly && (
              <div className="rounded-[10px] bg-info-surface px-3.5 py-2.5 text-[12px] text-text-secondary">Only HQ can change certifications and courses.</div>
            )}

            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full rounded-[10px]" />
                ))}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="block text-[12px] font-bold text-text">Name</label>
                    <input type="text" value={form.name} maxLength={64} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Espresso calibration" className={input} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[12px] font-bold text-text">Kind</label>
                    <select value={form.kind} onChange={(e) => set("kind", e.target.value as ModuleKind)} className={select}>
                      {KINDS.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[12px] font-bold text-text">Short description</label>
                  <input type="text" value={form.subtitle} maxLength={128} onChange={(e) => set("subtitle", e.target.value)} placeholder="Online course · 4 hours" className={input} />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="block text-[12px] font-bold text-text">How it&apos;s done</label>
                    <select value={form.delivery} onChange={(e) => set("delivery", e.target.value as Delivery)} className={select}>
                      {DELIVERIES.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[12px] font-bold text-text">Provider</label>
                    <input type="text" value={form.provider} maxLength={64} onChange={(e) => set("provider", e.target.value)} placeholder="BRUVI" className={input} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[12px] font-bold text-text">Length (minutes)</label>
                    <input type="number" min={1} value={form.duration} onChange={(e) => set("duration", e.target.value)} placeholder="240" className={cn(input, "tnum")} />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[12px] font-bold text-text">Valid for (months)</label>
                    <input type="number" min={1} max={120} value={form.validMonths} onChange={(e) => set("validMonths", e.target.value)} placeholder="Never expires" className={cn(input, "tnum")} />
                  </div>
                  {form.delivery === "EXTERNAL" && (
                    <div className="space-y-1.5">
                      <label className="block text-[12px] font-bold text-text">Fee paid by</label>
                      <select value={form.feePaidBy} onChange={(e) => set("feePaidBy", e.target.value as FeePaidBy)} className={select}>
                        <option value="BRUVI">BRUVI</option>
                        <option value="STAFF">The person</option>
                        <option value="NONE">Free</option>
                      </select>
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <label className="block text-[12px] font-bold text-text">New joiners have (days)</label>
                    <input type="number" min={0} max={90} value={form.dueOffsetDays} onChange={(e) => set("dueOffsetDays", e.target.value)} className={cn(input, "tnum")} />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[12px] font-bold text-text">Needed by</label>
                  <label className="flex items-center gap-2 text-[13px] text-text cursor-pointer">
                    <Checkbox checked={form.everyone} onCheckedChange={(v) => set("everyone", Boolean(v))} />
                    Everyone at the stores
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {roles.map((r) => {
                      const req = form.everyone ? "REQUIRED" : form.roles[r.id];
                      return (
                        <button key={r.id} type="button" disabled={form.everyone || readOnly} onClick={() => cycleRole(r.id)} className={cn(chip(req === "REQUIRED"), req === "OPTIONAL" && "border-primary text-primary")}>
                          {req === "REQUIRED" && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                          <span>{r.name}</span>
                          {req === "OPTIONAL" && <span className="text-[11px] font-semibold">· optional</span>}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-text-muted">Tap once for required, again for optional (to move up a role).</p>
                  {Object.values(form.roles).includes("OPTIONAL") && (
                    <input type="text" value={form.purpose} maxLength={120} onChange={(e) => set("purpose", e.target.value)} placeholder="Why take it: to move to the bar" className={input} />
                  )}
                </div>

                {expires && (
                  <>
                    <div className="space-y-2">
                      <label className="block text-[12px] font-bold text-text">Reminders</label>
                      <div className="flex flex-wrap gap-2">
                        {REMINDER_DAYS.map((d) => (
                          <button key={d} type="button" onClick={() => toggleReminder(d)} className={chip(form.reminders.includes(d))}>
                            {form.reminders.includes(d) && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                            <span>{d} days before</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <label className="block text-[12px] font-bold text-text">When it expires</label>
                      {EXPIRY.map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => set("expiryAction", o.id)}
                          className={cn(
                            "w-full rounded-[12px] border p-4 text-left flex items-start gap-3 transition-colors",
                            readOnly ? "cursor-default" : "cursor-pointer",
                            form.expiryAction === o.id ? "border-primary bg-surface-brand/40" : "border-border bg-white hover:bg-background-subtle",
                          )}
                        >
                          <span className={cn("mt-0.5 h-4 w-4 rounded-full border flex items-center justify-center shrink-0", form.expiryAction === o.id ? "border-primary" : "border-border-input")}>
                            {form.expiryAction === o.id && <span className="h-2 w-2 rounded-full bg-primary" />}
                          </span>
                          <div>
                            <p className="text-[13px] font-bold text-text">{o.title}</p>
                            <p className="text-[12px] text-text-muted">{o.detail}</p>
                          </div>
                        </button>
                      ))}
                    </div>

                    {form.expiryAction !== "NONE" && (
                      <div className="space-y-1.5">
                        <label className="block text-[12px] font-bold text-text">Days of grace</label>
                        <input type="number" min={0} max={90} value={form.graceDays} onChange={(e) => set("graceDays", e.target.value)} className="h-10 w-36 rounded-[10px] border border-border-input px-3 text-[13px] text-text outline-none focus:border-focus tnum" />
                      </div>
                    )}
                  </>
                )}

                {form.kind !== "COURSE" && (
                  <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                    <Checkbox checked={form.managerChecksCert} onCheckedChange={(v) => set("managerChecksCert", Boolean(v))} className="mt-0.5" />
                    <div>
                      <p className="text-[13px] font-bold text-text">A store manager checks every certificate</p>
                      <p className="text-[12px] text-text-muted">Uploaded in Your documents in the staff app</p>
                    </div>
                  </label>
                )}

                {inApp && (
                  <div className="space-y-3 rounded-[14px] border border-border p-4">
                    <p className="text-[13px] font-bold text-text">In the staff app</p>
                    <div className="space-y-1.5">
                      <label className="block text-[12px] font-bold text-text">Lesson</label>
                      <textarea value={form.lesson} maxLength={8000} rows={6} onChange={(e) => set("lesson", e.target.value)} className="w-full rounded-[10px] border border-border-input px-3 py-2 text-[13px] text-text outline-none focus:border-focus" />
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="col-span-2 space-y-1.5">
                        <label className="block text-[12px] font-bold text-text">Video or page link</label>
                        <input type="url" value={form.contentUrl} onChange={(e) => set("contentUrl", e.target.value)} placeholder="https://" className={input} />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-[12px] font-bold text-text">Pass mark %</label>
                        <input type="number" min={1} max={100} value={form.passMark} onChange={(e) => set("passMark", e.target.value)} className={cn(input, "tnum")} />
                      </div>
                    </div>
                    <QuizEditor questions={form.questions} onChange={setQuestions} readOnly={readOnly} />
                  </div>
                )}
              </>
            )}
          </fieldset>

          <div className="flex items-center gap-3 border-t border-border px-6 py-4 bg-white">
            {original && canEdit && (
              <Button type="button" variant="workspace" onClick={handleArchive} disabled={saving} className="h-10 gap-1.5" aria-label="Archive">
                <Archive className="h-4 w-4" />
              </Button>
            )}
            <Button type="button" variant="workspace" onClick={onClose} className="flex-1 h-10">
              {readOnly ? "Close" : "Cancel"}
            </Button>
            {!readOnly && (
              <Button type="submit" variant="default" disabled={saving || loading} className="flex-1 h-10 gap-1.5">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                <span>Save</span>
              </Button>
            )}
          </div>
        </form>
      </aside>
    </div>
  );
}

function QuizEditor({ questions, onChange, readOnly }: { questions: QuizQuestion[]; onChange: (q: QuizQuestion[]) => void; readOnly: boolean }) {
  const update = (i: number, q: Partial<QuizQuestion>) => onChange(questions.map((x, j) => (j === i ? { ...x, ...q } : x)));
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-[12px] font-bold text-text">Questions ({questions.length})</label>
        {!readOnly && questions.length < 30 && (
          <button
            type="button"
            onClick={() => onChange([...questions, { prompt: "", options: ["", ""], correctIndex: 0 }])}
            className="inline-flex items-center gap-1 text-[12px] font-bold text-primary cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add question
          </button>
        )}
      </div>
      {questions.map((q, i) => (
        <div key={i} className="space-y-2 rounded-[10px] bg-background-subtle p-3">
          <div className="flex items-start gap-2">
            <input
              type="text"
              value={q.prompt}
              maxLength={300}
              onChange={(e) => update(i, { prompt: e.target.value })}
              placeholder={`Question ${i + 1}`}
              className="h-9 flex-1 rounded-[8px] border border-border-input bg-white px-2.5 text-[13px] outline-none focus:border-focus"
            />
            {!readOnly && (
              <button type="button" aria-label="Remove question" onClick={() => onChange(questions.filter((_, j) => j !== i))} className="h-9 w-9 flex items-center justify-center text-text-muted hover:text-error cursor-pointer">
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
          {q.options.map((o, k) => (
            <div key={k} className="flex items-center gap-2 pl-1">
              <input type="radio" name={`correct-${i}`} checked={q.correctIndex === k} onChange={() => update(i, { correctIndex: k })} aria-label="Right answer" className="cursor-pointer" />
              <input
                type="text"
                value={o}
                maxLength={160}
                onChange={(e) => update(i, { options: q.options.map((x, j) => (j === k ? e.target.value : x)) })}
                placeholder={`Answer ${k + 1}`}
                className="h-8 flex-1 rounded-[8px] border border-border-input bg-white px-2.5 text-[12px] outline-none focus:border-focus"
              />
              {!readOnly && q.options.length > 2 && (
                <button
                  type="button"
                  aria-label="Remove answer"
                  onClick={() => update(i, { options: q.options.filter((_, j) => j !== k), correctIndex: q.correctIndex >= k && q.correctIndex > 0 ? q.correctIndex - 1 : q.correctIndex })}
                  className="text-text-muted hover:text-error cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
          {!readOnly && q.options.length < 6 && (
            <button type="button" onClick={() => update(i, { options: [...q.options, ""] })} className="pl-6 text-[12px] font-semibold text-text-muted hover:text-text cursor-pointer">
              + Answer
            </button>
          )}
        </div>
      ))}
      {questions.length > 0 && <p className="text-[11px] text-text-muted">The selected circle marks the right answer.</p>}
    </div>
  );
}
