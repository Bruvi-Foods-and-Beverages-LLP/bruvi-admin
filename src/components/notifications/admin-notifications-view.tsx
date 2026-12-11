"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, ClipboardCheck } from "lucide-react";
import { ModuleEmptyState, ModuleQueryBody } from "@/components/feedback/module-state";
import { InventoryModuleHeader } from "@/components/inventory/inventory-header-and-tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SlideOverDrawer } from "@/components/ui/slide-over-drawer";
import { TabBar } from "@/components/ui/tab-bar";
import { apiClient } from "@/lib/api/client";
import { formatDateTime } from "@/lib/utils/formatters";
import { cn } from "@/lib/utils/cn";
import { useAuthStore } from "@/stores/use-auth-store";
import {
  ADMIN_INBOX_URL, APPROVAL_LABELS, APPROVAL_PAGE_SIZE, useAdminInboxSummary,
  type AdminNotification, type Approval, type ApprovalCategory, type ApprovalPage,
  type ApprovalState, type GeneralInboxPage,
} from "@/lib/notifications/admin-inbox";
import { ApprovalDrawer, ApprovalStatus } from "./approval-drawer";

type Tab = "general" | "approvals";
const HEAD_TITLE = "text-[18px] leading-[26px] font-extrabold text-text";
const CAPTION = "text-[12px] leading-[16px] font-medium text-text-secondary";

export function AdminNotificationsView({ initialTab }: { initialTab: Tab }) {
  const summary = useAdminInboxSummary();
  const [tab, setTab] = React.useState<Tab>(initialTab);
  return (
    <div className="w-full flex flex-col gap-[24px] pb-[32px]">
      <div className="flex flex-col gap-[16px]">
        <InventoryModuleHeader
          title="Notifications"
          breadcrumb="Workspace / Notifications"
          className="[&_h1]:text-[32px]! [&_h1]:leading-[38px]!"
          breadcrumbClassName="text-[14px] leading-[20px] font-normal text-text-secondary"
        />
        <TabBar<Tab>
          ariaLabel="Inbox sections"
          activeId={tab}
          onChange={setTab}
          items={[
            { id: "general", label: "General", badge: tabBadge(summary.data?.general.unreadCount) },
            { id: "approvals", label: "Approvals", badge: tabBadge(summary.data?.needsReview) },
          ]}
        />
      </div>

      {tab === "approvals" ? <ApprovalsInbox /> : (
        <GeneralInbox
          categories={summary.data?.general.categories ?? []}
          unreadCount={summary.data?.general.unreadCount}
        />
      )}
    </div>
  );
}

function tabBadge(count?: number) {
  return count ? <Badge className="bg-error-surface text-error">{count}</Badge> : undefined;
}

function CategoryFilters({ items, active, onChange }: {
  items: { id: string; title: string; total: number }[];
  active: string;
  onChange: (id: string) => void;
}) {
  if (!items.some((item) => item.total > 0)) return null;

  return (
    <div aria-label="Filter by notification category" className="flex flex-wrap items-center gap-[8px]">
      {[{ id: "all", title: "All", total: 0 }, ...items.filter((item) => item.total > 0)].map((item) => (
        <Button
          key={item.id}
          type="button"
          size="compact"
          variant={active === item.id ? "default" : "workspace"}
          className="rounded-[18px] shadow-none"
          aria-pressed={active === item.id}
          onClick={() => onChange(item.id)}
        >
          {item.title}{item.total ? ` · ${item.total}` : ""}
        </Button>
      ))}
    </div>
  );
}

function ApprovalsInbox() {
  const account = useAuthStore((state) => state.user?.id);
  const [state, setState] = React.useState<ApprovalState>("pending");
  const [category, setCategory] = React.useState("all");
  const [page, setPage] = React.useState(1);
  const [selected, setSelected] = React.useState<{ item: Approval; approve: boolean } | null>(null);
  const [notice, setNotice] = React.useState("");
  const query = useQuery({
    queryKey: ["admin-inbox", account, "approvals", state, category, page],
    queryFn: ({ signal }) => apiClient.get<ApprovalPage>(ADMIN_INBOX_URL + "/approvals", {
      params: { state, category: category === "all" ? undefined : category, page, limit: APPROVAL_PAGE_SIZE },
      signal,
    }),
    enabled: !!account,
    refetchInterval: state === "pending" ? 20_000 : false,
    retry: false,
  });
  const categories = Object.entries(query.data?.categories ?? {}).map(([id, total]) => ({
    id, title: APPROVAL_LABELS[id as ApprovalCategory], total,
  }));
  // A decision can remove the last record from a page or category.
  const total = query.data?.total;
  const lastPage = Math.max(1, Math.ceil((total ?? 0) / APPROVAL_PAGE_SIZE));
  const items = query.data?.items ?? [];

  function changeFilter(nextState: ApprovalState, nextCategory: string) {
    setState(nextState);
    setCategory(nextCategory);
    setPage(1);
  }

  function openRequest(item: Approval, approve = false) {
    setNotice("");
    setSelected({ item, approve });
  }

  return (
    <section className="flex min-w-0 flex-col gap-[16px]" aria-label="Approvals">
      <div className="flex flex-wrap items-center justify-between gap-[12px]">
        <CategoryFilters items={categories} active={category} onChange={(value) => changeFilter(state, value)} />
        <div aria-label="Approval status" className="ml-auto flex gap-[8px]">
          <Button size="compact" variant={state === "pending" ? "secondary" : "ghost"} aria-pressed={state === "pending"} onClick={() => changeFilter("pending", "all")}>Pending</Button>
          <Button size="compact" variant={state === "resolved" ? "secondary" : "ghost"} aria-pressed={state === "resolved"} onClick={() => changeFilter("resolved", "all")}>Resolved</Button>
        </div>
      </div>

      {notice && <p role="status" className="rounded-[12px] bg-success-surface px-[16px] py-[12px] text-label text-success">{notice}</p>}
      {!query.data ? <ModuleQueryBody error={query.error} retry={query.refetch} label="Loading approvals…" /> : (
        <Card className="rounded-[16px] shadow-none">
          <div className="flex min-h-[58px] items-center justify-between gap-[12px] border-b border-border px-[20px]">
            <h2 className={HEAD_TITLE}>{state === "pending" ? "Awaiting approval" : "Resolved requests"}</h2>
            <span className={CAPTION}>{total} {total === 1 ? "request" : "requests"}</span>
          </div>
          {items.length ? (
            <ul className="divide-y divide-border">
              {items.map((item) => (
                <li key={`${item.category}:${item.id}`} className="flex flex-wrap items-center gap-x-[16px] gap-y-[8px] px-[16px] py-[14px] sm:px-[20px]">
                  <button
                    type="button"
                    aria-label={`Open ${item.title} · ${item.context}`}
                    onClick={() => openRequest(item)}
                    className="group flex min-w-[220px] flex-1 cursor-pointer items-center gap-[12px] rounded-[12px] text-left focus-visible:outline-2 focus-visible:outline-focus"
                  >
                    <span className="grid size-[40px] shrink-0 place-items-center rounded-[12px] bg-surface-brand text-primary"><ClipboardCheck size={20} aria-hidden /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-label text-text group-hover:underline">{item.title}</span>
                      <span className={cn(CAPTION, "block break-words")}>{APPROVAL_LABELS[item.category]} · {item.context}{item.submitted_by ? ` · ${item.submitted_by}` : ""}</span>
                    </span>
                  </button>
                  <div className="ml-auto flex flex-wrap items-center justify-end gap-[8px]">
                    <span className={CAPTION}>{formatDateTime(item.decision_at ?? item.submitted_at)}</span>
                    <ApprovalStatus status={item.status} />
                    <Button
                      type="button"
                      size="compact"
                      variant={item.can_review ? "default" : "workspace"}
                      aria-label={`${item.can_review ? "Approve" : "View"} ${item.title} · ${item.context}`}
                      onClick={() => openRequest(item, item.can_review)}
                    >
                      {item.can_review ? "Approve" : "View"}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <ModuleEmptyState
              title={state === "pending" ? "No pending approvals" : "No resolved approvals"}
              description="Requests you can access across Inventory, Warehouse, and Recipes will appear here."
              actionLabel={category !== "all" ? "Clear category" : page > 1 ? "Back to first page" : undefined}
              onAction={() => changeFilter(state, "all")}
            />
          )}
          {(lastPage > 1 || page > 1) && (
            <div className="flex items-center justify-end gap-[12px] border-t border-border px-[20px] py-[12px]">
              <span className={CAPTION}>Page {page} of {lastPage}</span>
              <Button size="compact" variant="workspace" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <Button size="compact" variant="workspace" disabled={page >= lastPage} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          )}
        </Card>
      )}
      {selected && (
        <ApprovalDrawer
          key={`${selected.item.category}:${selected.item.id}`}
          item={selected.item}
          startApproval={selected.approve}
          onClose={() => setSelected(null)}
          onDecision={(message) => { setSelected(null); setNotice(message); setPage(1); }}
        />
      )}
    </section>
  );
}

function GeneralInbox({ categories, unreadCount }: {
  categories: { id: string; title: string; total: number }[];
  unreadCount?: number;
}) {
  const account = useAuthStore((state) => state.user?.id);
  const client = useQueryClient();
  const [category, setCategory] = React.useState("all");
  const [cursors, setCursors] = React.useState<string[]>([]);
  const [selected, setSelected] = React.useState<AdminNotification | null>(null);
  const cursor = cursors.at(-1);
  const query = useQuery({
    queryKey: ["admin-inbox", account, "general", category, cursor],
    queryFn: ({ signal }) => apiClient.get<GeneralInboxPage>(ADMIN_INBOX_URL, {
      params: { category: category === "all" ? undefined : category, cursor, limit: 20 }, signal,
    }),
    enabled: !!account,
    retry: false,
  });
  const read = useMutation({
    mutationFn: (id?: string) => id
      ? apiClient.post(`${ADMIN_INBOX_URL}/${id}/read`, {})
      : apiClient.post(ADMIN_INBOX_URL + "/read-all", category === "all" ? {} : { category }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["admin-inbox", account] }),
  });
  const items = query.data?.items ?? [];
  const link = selected?.link;
  const safeLink = link && /^\/(?![\/\\])[^\\\u0000-\u001f]*$/.test(link) ? link : null;

  return (
    <section className="flex min-w-0 flex-col gap-[16px]" aria-label="General notifications">
      <div className="flex flex-wrap items-center justify-between gap-[12px]">
        <CategoryFilters items={categories} active={category} onChange={(value) => { setCategory(value); setCursors([]); }} />
        {(unreadCount ?? 0) > 0 && (
          <Button className="ml-auto" size="compact" variant="workspace" disabled={read.isPending} onClick={() => read.mutate(undefined)}>Mark all read</Button>
        )}
      </div>
      {read.error && <p role="alert" className="text-body-s text-error">{read.error.message}</p>}
      {!query.data ? <ModuleQueryBody error={query.error} retry={query.refetch} label="Loading notifications…" /> : (
        <Card className="rounded-[16px] shadow-none">
          <div className="flex min-h-[58px] items-center justify-between gap-[12px] border-b border-border px-[20px]">
            <h2 className={HEAD_TITLE}>General notifications</h2>
            {typeof unreadCount === "number" && <span className={CAPTION}>{unreadCount} unread</span>}
          </div>
          {items.length ? (
            <ul className="divide-y divide-border">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => { setSelected(item); if (!item.read) read.mutate(item.id); }}
                    className="flex w-full cursor-pointer items-center gap-[16px] px-[20px] py-[14px] text-left hover:bg-background-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
                  >
                    <span className="grid size-[40px] shrink-0 place-items-center rounded-[12px] bg-surface-brand text-primary"><Bell size={20} aria-hidden /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-label">{item.title}</span>
                      <span className={cn(CAPTION, "block truncate")}>{item.body}</span>
                    </span>
                    <span className={cn(CAPTION, "hidden shrink-0 sm:block")}>{formatDateTime(item.createdAt)}</span>
                    {!item.read && <Badge className="bg-info-surface text-info">Unread</Badge>}
                  </button>
                </li>
              ))}
            </ul>
          ) : <ModuleEmptyState title="No notifications" description="Updates addressed to your account will appear here." />}
          {(cursors.length > 0 || query.data.nextCursor) && (
            <div className="flex justify-end gap-[8px] border-t border-border px-[20px] py-[12px]">
              <Button size="compact" variant="workspace" disabled={!cursors.length} onClick={() => setCursors((previous) => previous.slice(0, -1))}>Previous</Button>
              <Button size="compact" variant="workspace" disabled={!query.data.nextCursor} onClick={() => {
                const next = query.data.nextCursor;
                if (next) setCursors((previous) => [...previous, next]);
              }}>Next</Button>
            </div>
          )}
        </Card>
      )}
      <SlideOverDrawer open={!!selected} onClose={() => setSelected(null)} title={selected?.title ?? "Notification"}
        subtitle={selected ? formatDateTime(selected.createdAt) : undefined}
        footer={safeLink ? <Button asChild size="compact"><Link href={safeLink}>Open related page</Link></Button> : undefined}
      >
        <p className="break-words whitespace-pre-wrap text-body-s text-text">{selected?.body}</p>
      </SlideOverDrawer>
    </section>
  );
}
