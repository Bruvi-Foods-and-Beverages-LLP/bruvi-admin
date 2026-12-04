"use client";

import * as React from "react";
import { AdminAuthClient } from "@/features/auth/api/auth-client";

const STREAM_URL = "/api/proxy/events/stream";
const MAX_BACKOFF_MS = 30_000;
/** Several changes in a burst (clock-in, then a document) refetch once. */
const DEBOUNCE_MS = 400;

export interface StaffChangeEvent {
  userId: string;
  outletId: string | null;
  change: "shift" | "documents" | "onboarding" | "access" | "status" | "profile";
}

export interface ChecklistChangeEvent {
  templateId: string;
  outletId: string;
}

export interface RotaChangeEvent {
  outletId: string;
  /** Monday of the week that changed. */
  weekStart: string;
  userIds: string[];
}

/**
 * One event type on the shared Server-Sent Events stream, debounced. Refetches when the tab
 * comes back into focus (`onChange(null)`), so nothing is missed while the stream was down.
 * Reconnects with backoff, refreshing the session first.
 */
function useLiveEvent<E>(type: string, accept: (event: E) => boolean, onChange: (event: E | null) => void, key: string) {
  const [connected, setConnected] = React.useState(false);
  const handlerRef = React.useRef(onChange);
  const acceptRef = React.useRef(accept);
  React.useEffect(() => {
    handlerRef.current = onChange;
    acceptRef.current = accept;
  }, [onChange, accept]);

  React.useEffect(() => {
    if (typeof window === "undefined" || typeof EventSource === "undefined") return;
    let source: EventSource | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let debounce: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;
    let stopped = false;
    let pending: { event: E | null } | null = null;

    const flush = () => {
      if (pending) handlerRef.current(pending.event);
      pending = null;
    };
    const queue = (event: E | null) => {
      pending = { event };
      if (debounce) clearTimeout(debounce);
      debounce = setTimeout(flush, DEBOUNCE_MS);
    };

    const deliver = (raw: MessageEvent<string>) => {
      try {
        const data = JSON.parse(raw.data) as E;
        if (acceptRef.current(data)) queue(data);
      } catch {
        // ignore malformed events
      }
    };

    const onFocus = () => {
      if (document.visibilityState === "visible") queue(null);
    };

    const scheduleReconnect = async () => {
      if (stopped) return;
      setConnected(false);
      attempt += 1;
      if (attempt <= 2) {
        await AdminAuthClient.refreshSession(AdminAuthClient.getToken()).catch(() => null);
      }
      retryTimer = setTimeout(connect, Math.min(MAX_BACKOFF_MS, 1000 * 2 ** Math.min(attempt - 1, 5)));
    };

    function connect() {
      if (stopped) return;
      source = new EventSource(STREAM_URL);
      source.addEventListener("ready", () => {
        attempt = 0;
        setConnected(true);
      });
      source.addEventListener(type, deliver as EventListener);
      source.onerror = () => {
        if (source?.readyState === EventSource.CLOSED) {
          source.close();
          void scheduleReconnect();
        } else {
          setConnected(false);
        }
      };
    }

    connect();
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      stopped = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (debounce) clearTimeout(debounce);
      document.removeEventListener("visibilitychange", onFocus);
      source?.close();
    };
  }, [type, key]);

  return { connected };
}

/**
 * Live staff changes (`staff.updated`): a clock-in, a break, a document, onboarding or a
 * sign-in on the staff app, or another admin's edit. `onChange` gets the change after a short
 * debounce; the screen refetches what it shows. Pass `userId` to hear about one person only.
 */
export function useStaffEvents(onChange: (event: StaffChangeEvent) => void, userId?: string): { connected: boolean } {
  const accept = React.useCallback((e: StaffChangeEvent) => Boolean(e.userId) && (!userId || e.userId === userId), [userId]);
  const handle = React.useCallback(
    (e: StaffChangeEvent | null) => onChange(e ?? { userId: userId ?? "", outletId: null, change: "status" }),
    [onChange, userId],
  );
  return useLiveEvent<StaffChangeEvent>("staff.updated", accept, handle, userId ?? "");
}

/**
 * Live rota changes at one store (`rota.updated`): a shift added, edited or cancelled, the week
 * published or copied, or the coverage targets, by anyone. `onChange(null)` = the tab came back.
 */
export function useRotaEvents(outletId: string | null, onChange: (event: RotaChangeEvent | null) => void): { connected: boolean } {
  const accept = React.useCallback((e: RotaChangeEvent) => Boolean(outletId) && e.outletId === outletId, [outletId]);
  return useLiveEvent<RotaChangeEvent>("rota.updated", accept, onChange, outletId ?? "");
}

/**
 * Live checklist progress (`checklist.updated`): an item ticked, a reading or photo, a submit, or
 * a run marked missed, at any store. Pass `templateId` to hear about one checklist only.
 * `onChange(null)` = the tab came back.
 */
export function useChecklistEvents(
  onChange: (event: ChecklistChangeEvent | null) => void,
  templateId?: string,
): { connected: boolean } {
  const accept = React.useCallback(
    (e: ChecklistChangeEvent) => Boolean(e.templateId) && (!templateId || e.templateId === templateId),
    [templateId],
  );
  return useLiveEvent<ChecklistChangeEvent>("checklist.updated", accept, onChange, templateId ?? "");
}

export interface AnnouncementsChangeEvent {
  announcementId: string | null;
}

/**
 * Announcements changed: one written, sent, taken down, read or got. `null` means a reconnect or
 * the tab came back, so refetch.
 */
export function useAnnouncementsEvents(
  onChange: (event: AnnouncementsChangeEvent | null) => void,
): { connected: boolean } {
  const accept = React.useCallback(() => true, []);
  return useLiveEvent<AnnouncementsChangeEvent>("announcements.updated", accept, onChange, "announcements");
}

/** Training changed: the catalog, an assignment, a certificate. `null` means a reconnect, so refetch. */
export function useTrainingEvents(onChange: (event: { at: string } | null) => void): { connected: boolean } {
  const accept = React.useCallback(() => true, []);
  return useLiveEvent<{ at: string }>("training.updated", accept, onChange, "training");
}

export interface TasksChangeEvent {
  area: "tasks" | "temperature" | "issues";
  outletId: string | null;
}

/**
 * Store tasks changed: a rule, a run done or missed, a temperature reading, an issue. `areas`
 * picks which ones the screen cares about; `null` means a reconnect, so refetch everything.
 */
export function useTasksEvents(
  onChange: (event: TasksChangeEvent | null) => void,
  areas: ReadonlyArray<TasksChangeEvent["area"]>,
): { connected: boolean } {
  const key = areas.join(",");
  const accept = React.useCallback((e: TasksChangeEvent) => key.split(",").includes(e.area), [key]);
  return useLiveEvent<TasksChangeEvent>("tasks.updated", accept, onChange, key);
}
