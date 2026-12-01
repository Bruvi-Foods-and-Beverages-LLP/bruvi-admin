"use client";

import * as React from "react";
import { ApiClientError } from "@/lib/api/client";
import {
  StaffOnboardingApi,
  type HireDraft,
  type HireDraftPatch,
  type HireIssue,
  type HireResponse,
  type HireValidation,
} from "@/lib/api/staff-onboarding";

/** How long to wait after the last edit before saving. */
const SAVE_DELAY_MS = 700;

export type SaveState = "idle" | "pending" | "saving" | "saved" | "error";

interface ErrorBody {
  code?: string;
  message?: string;
  details?: { errors?: HireIssue[] } & Partial<HireResponse>;
}

function errorBody(error: unknown): ErrorBody | null {
  if (error instanceof ApiClientError) return error.response as unknown as ErrorBody;
  return null;
}

/**
 * The server copy of an "Invite staff" draft, saved as the user types.
 *
 * - Edits show at once and are sent after a short pause, one save at a time,
 *   with the version last read (If-Match).
 * - 409 (someone else saved): their copy is taken, and edits typed since are
 *   kept on top of it.
 * - 422 (a value the server refuses, e.g. a landline): the input stays as
 *   typed with its error, and the rest of the change is still saved.
 */
export function useHireDraft(hireId: string | null) {
  const [hire, setHire] = React.useState<HireDraft | null>(null);
  const [validation, setValidation] = React.useState<HireValidation | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [saveState, setSaveState] = React.useState<SaveState>("idle");
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [conflictNotice, setConflictNotice] = React.useState(false);

  const versionRef = React.useRef<number>(0);
  const pendingRef = React.useRef<HireDraftPatch>({});
  /** Values the server refused, kept on screen until edited again. */
  const rejectedRef = React.useRef<HireDraftPatch>({});
  const inflightRef = React.useRef<Promise<void> | null>(null);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const hireIdRef = React.useRef(hireId);
  React.useEffect(() => {
    hireIdRef.current = hireId;
  }, [hireId]);
  /** Lets a save schedule the next flush without a circular dependency. */
  const flushRef = React.useRef<() => Promise<void>>(async () => {});

  const overlay = React.useCallback(
    (server: HireDraft): HireDraft => ({ ...server, ...rejectedRef.current, ...pendingRef.current }) as HireDraft,
    [],
  );

  const apply = React.useCallback(
    (res: HireResponse) => {
      versionRef.current = res.version;
      setValidation(res.validation);
      setHire(overlay(res.hire));
    },
    [overlay],
  );

  // Load
  React.useEffect(() => {
    if (!hireId) return;
    let cancelled = false;
    StaffOnboardingApi.getHire(hireId)
      .then((res) => {
        if (cancelled) return;
        pendingRef.current = {};
        rejectedRef.current = {};
        setLoadError(null);
        apply(res);
      })
      .catch((error) => {
        if (cancelled) return;
        const status = error instanceof ApiClientError ? error.statusCode : 0;
        setLoadError(status === 404 ? "This draft was not found, or it belongs to a store you do not manage." : "Could not load the draft.");
      });
    return () => {
      cancelled = true;
    };
  }, [hireId, apply]);

  const send = React.useCallback(
    async (patch: HireDraftPatch): Promise<void> => {
      const id = hireIdRef.current;
      if (!id || Object.keys(patch).length === 0) return;
      setSaveState("saving");
      try {
        const res = await StaffOnboardingApi.updateHire(id, versionRef.current, patch);
        setFieldErrors((prev) => {
          const next = { ...prev };
          for (const key of Object.keys(patch)) delete next[key];
          return next;
        });
        apply(res);
        setSaveError(null);
        setSaveState(Object.keys(pendingRef.current).length ? "pending" : "saved");
      } catch (error) {
        const body = errorBody(error);
        const status = error instanceof ApiClientError ? error.statusCode : 0;

        if (status === 409 && body?.code === "VERSION_CONFLICT" && body.details?.hire) {
          // Someone else saved first: take their copy, then save this change on top of it
          // (only the fields edited here change; theirs are kept).
          pendingRef.current = { ...patch, ...pendingRef.current };
          apply(body.details as HireResponse);
          setConflictNotice(true);
          setSaveState("pending");
          if (timerRef.current) clearTimeout(timerRef.current);
          timerRef.current = setTimeout(() => void flushRef.current(), 0);
          return;
        }

        if (status === 422 && body?.details?.errors?.length) {
          const errors = body.details.errors;
          const refused = new Set(errors.map((e) => e.field));
          setFieldErrors((prev) => {
            const next = { ...prev };
            for (const e of errors) next[e.field] = e.message;
            return next;
          });
          const rest: HireDraftPatch = {};
          for (const [key, value] of Object.entries(patch)) {
            if (refused.has(key)) (rejectedRef.current as Record<string, unknown>)[key] = value;
            else (rest as Record<string, unknown>)[key] = value;
          }
          // Cross-field refusals (e.g. under 18) name one field but block the whole change.
          const sameAgain = Object.keys(rest).length === Object.keys(patch).length;
          if (Object.keys(rest).length && !sameAgain) {
            // Save the rest of the change on its own.
            pendingRef.current = { ...rest, ...pendingRef.current };
            if (timerRef.current) clearTimeout(timerRef.current);
            timerRef.current = setTimeout(() => void flushRef.current(), 0);
          } else if (sameAgain) {
            for (const [key, value] of Object.entries(rest)) (rejectedRef.current as Record<string, unknown>)[key] = value;
          }
          setSaveState("error");
          setSaveError(errors[0].message);
          return;
        }

        if (status === 409 && body?.code === "NOT_EDITABLE") {
          setSaveState("error");
          setSaveError("This hire has moved on and can no longer be edited here.");
          return;
        }

        // Network or server trouble: keep the change and try again on the next edit or save.
        pendingRef.current = { ...patch, ...pendingRef.current };
        setSaveState("error");
        setSaveError(body?.message ?? "Could not save. Check your connection.");
      }
    },
    [apply],
  );

  const flush = React.useCallback(async (): Promise<void> => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    while (inflightRef.current) await inflightRef.current;
    const patch = pendingRef.current;
    if (Object.keys(patch).length === 0) return;
    pendingRef.current = {};
    const run = send(patch).finally(() => {
      inflightRef.current = null;
    });
    inflightRef.current = run;
    await run;
  }, [send]);

  React.useEffect(() => {
    flushRef.current = flush;
  }, [flush]);

  const update = React.useCallback(
    (patch: HireDraftPatch, opts: { immediate?: boolean } = {}) => {
      for (const key of Object.keys(patch)) delete (rejectedRef.current as Record<string, unknown>)[key];
      pendingRef.current = { ...pendingRef.current, ...patch };
      setFieldErrors((prev) => {
        const next = { ...prev };
        for (const key of Object.keys(patch)) delete next[key];
        return next;
      });
      setHire((prev) => (prev ? ({ ...prev, ...patch } as HireDraft) : prev));
      setSaveState("pending");
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => void flush(), opts.immediate ? 0 : SAVE_DELAY_MS);
    },
    [flush],
  );

  // Warn before leaving with unsaved changes.
  React.useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (Object.keys(pendingRef.current).length || inflightRef.current) {
        event.preventDefault();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  React.useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  return {
    hire,
    validation,
    loadError,
    saveState,
    saveError,
    fieldErrors,
    conflictNotice,
    dismissConflict: () => setConflictNotice(false),
    /** The version last saved, for actions that must act on what was reviewed. */
    getVersion: () => versionRef.current,
    update,
    flush,
  };
}

export type HireDraftController = ReturnType<typeof useHireDraft>;
