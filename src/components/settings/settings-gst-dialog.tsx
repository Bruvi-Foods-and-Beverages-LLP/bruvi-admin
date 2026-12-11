"use client";

import * as React from "react";
import { CircleCheck, Plus } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { FormField, FormInput, FormSelect } from "@/components/ui/form-field";
import { FinanceApi } from "@/lib/api/finance";
import { GST_STATES, gstinProblem, panOf } from "@/lib/settings/gstin";
import { cn } from "@/lib/utils/cn";

const STATES = Object.entries(GST_STATES).sort((a, b) => a[1].localeCompare(b[1]));

/**
 * A154.1 Settings — Add a GST registration (Figma node 829:315235)
 */
export function AddGstRegistrationDialog({
  registeredStates,
  onClose,
  onAdded,
}: {
  registeredStates: string[];
  onClose: () => void;
  onAdded: (state: string) => void;
}) {
  const ref = React.useRef<HTMLDialogElement>(null);
  const titleId = React.useId();
  React.useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  const context = useQuery({ queryKey: ["gst-registration-context"], queryFn: FinanceApi.getGstRegistrationContext, retry: false });
  const taken = new Set(registeredStates.map((s) => s.toLowerCase()));
  const firstFree = STATES.find(([, name]) => !taken.has(name.toLowerCase()))?.[1] ?? "";
  const [state, setState] = React.useState(firstFree);
  const [gstin, setGstin] = React.useState("");
  const [siteId, setSiteId] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const value = gstin.trim().toUpperCase();
  const problem = value.length === 15 ? gstinProblem(value, state) : null;
  const ok = value.length === 15 && !problem;
  const pan = ok ? panOf(value) : null;
  const filePan = context.data?.pan ?? null;
  const stores = (context.data?.stores ?? []).filter((s) => (s.state ?? "").toLowerCase() === state.toLowerCase());
  const site = stores.find((s) => s.id === siteId) ?? stores[0];

  const add = useMutation({
    mutationFn: () =>
      FinanceApi.createGstRegistration({
        stateName: state,
        gstin: value,
        subtitle: site ? [site.city, site.name].filter(Boolean).join(" · ") : "No stores yet",
        sitesLabel: String(stores.length),
      }),
    onSuccess: () => onAdded(state),
    onError: (e) => setError(e.message),
  });
  const busy = add.isPending;

  const facts: Array<[string, React.ReactNode, "good" | "warn" | "muted"]> = [
    ["Legal name", context.data?.legalName ?? "—", context.data?.legalName ? "good" : "muted"],
    ["Status on GST portal", "N/A · not connected to the GST portal", "muted"],
    [
      "PAN",
      !pan ? "—" : !filePan ? pan : pan === filePan ? `Matches ${filePan}` : `Differs from ${filePan} on file`,
      !pan ? "muted" : !filePan || pan === filePan ? "good" : "warn",
    ],
  ];

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-[560px] overflow-hidden rounded-[20px] border border-border bg-surface p-0 text-text shadow-overlay backdrop:bg-surface-inverse/40"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (ok && !busy && state && !taken.has(state.toLowerCase())) add.mutate();
        }}
      >
        <div className="flex flex-col gap-4 p-6">
          <div>
            <span className="text-overline text-text-muted">SETTINGS · TAX</span>
            <h2 id={titleId} className="mt-1 font-sans text-[22px] leading-[30px] font-extrabold">
              Add a GST registration
            </h2>
            <p className="mt-1 text-body-s text-text-secondary">
              Needed before the first store opens in a new state. Invoices from that state use this GSTIN.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="State" htmlFor="gst-state">
              <FormSelect
                id="gst-state"
                value={state}
                disabled={busy}
                onChange={(e) => {
                  setState(e.target.value);
                  setSiteId("");
                  setError(null);
                }}
              >
                {STATES.map(([code, name]) => (
                  <option key={code} value={name} disabled={taken.has(name.toLowerCase())}>
                    {name}
                    {taken.has(name.toLowerCase()) ? " · registered" : ""}
                  </option>
                ))}
              </FormSelect>
            </FormField>
            <FormField label="GSTIN" htmlFor="gst-gstin">
              <div className="relative">
                <FormInput
                  id="gst-gstin"
                  value={gstin}
                  maxLength={15}
                  disabled={busy}
                  placeholder={`${STATES.find(([, n]) => n === state)?.[0] ?? "29"}ABCDE1234F1Z5`}
                  onChange={(e) => {
                    setGstin(e.target.value.toUpperCase().replace(/\s/g, ""));
                    setError(null);
                  }}
                  className="pr-9 uppercase tnum"
                />
                {ok && <CircleCheck className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-success" aria-label="Valid GSTIN" />}
              </div>
            </FormField>
          </div>
          {problem && (
            <p role="alert" className="-mt-2 text-caption text-error">
              {problem}
            </p>
          )}

          <dl className="divide-y divide-border rounded-[12px] bg-background-subtle px-4">
            {facts.map(([k, v, tone]) => (
              <div key={k} className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-body-s text-text-secondary">{k}</dt>
                <dd
                  className={cn(
                    "text-right text-label",
                    tone === "good" && "text-success",
                    tone === "warn" && "text-warning",
                    tone === "muted" && "text-text-muted",
                  )}
                >
                  {v}
                </dd>
              </div>
            ))}
          </dl>

          <FormField label="Sites" htmlFor="gst-sites">
            <FormSelect
              id="gst-sites"
              value={site?.id ?? ""}
              disabled={busy || stores.length === 0}
              onChange={(e) => setSiteId(e.target.value)}
            >
              {stores.length === 0 && <option value="">No stores in {state || "this state"} yet</option>}
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {[s.city, s.name].filter(Boolean).join(" · ")}
                </option>
              ))}
            </FormSelect>
            <span className="text-caption text-text-muted">
              {stores.length
                ? `${stores.length} active store${stores.length === 1 ? "" : "s"} in ${state}; the one chosen is shown as the principal place`
                : "The registration is saved now and covers stores as they open"}
            </span>
          </FormField>

          <label className="flex items-center gap-2 text-label text-text-muted" title="N/A · Tally Prime isn't connected">
            <input type="checkbox" disabled className="h-4 w-4" />
            Add a {state || "state"} ledger in Tally
            <span className="text-[10px] font-bold">N/A</span>
          </label>

          {error && (
            <p role="alert" className="text-caption text-error">
              {error}
            </p>
          )}
        </div>
        <div className="flex justify-end gap-2 border-t border-border bg-background-subtle px-6 py-4">
          <Button type="button" variant="workspace" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!ok || busy || !state}>
            <Plus className="h-4 w-4" />
            {busy ? "Adding…" : "Add registration"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
