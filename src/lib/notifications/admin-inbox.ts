"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { useAuthStore } from "@/stores/use-auth-store";

export const ADMIN_INBOX_URL = "/admin/notifications/inbox";
export const APPROVAL_PAGE_SIZE = 20;

export type ApprovalCategory = "inventory" | "warehouse" | "recipe";
export type ApprovalState = "pending" | "resolved";

export interface Approval {
  category: ApprovalCategory;
  id: string;
  parent_id: string | null;
  location_id: string | null;
  title: string;
  context: string;
  submitted_by: string | null;
  submitted_at: string;
  status: "pending" | "approved" | "rejected" | "changes_requested";
  can_review: boolean;
  decision_by: string | null;
  decision_at: string | null;
}

export interface ApprovalDetail extends Approval {
  can_reject?: boolean;
  review_block?: "own_inventory_request" | "permission" | "restricted";
  subtype: "count" | "adjust" | "purchase_order" | "recipe_version";
  note: string | null;
  currency?: string;
  facts: Record<string, string | number | null>;
  lines: {
    id: string;
    name: string;
    unit: string;
    quantity: number;
    expected?: number | null;
    unitPriceMinor?: number;
    totalMinor?: number;
    variant?: string;
  }[];
  signoffs?: {
    id: string;
    name: string;
    role: string;
    status: string;
    comment: string | null;
    at: string | null;
  }[];
}

export interface ApprovalPage {
  items: Approval[];
  total: number;
  attention: number;
  categories: Partial<Record<ApprovalCategory, number>>;
}

export interface AdminNotification {
  id: string;
  category: string;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}

export interface GeneralInboxPage {
  items: AdminNotification[];
  nextCursor: string | null;
}

interface InboxSummary {
  approvalCount: number;
  needsReview: number;
  general: {
    unreadCount: number;
    total: number;
    categories: { id: string; title: string; total: number; unread: number }[];
  };
}

export const APPROVAL_LABELS: Record<ApprovalCategory, string> = {
  inventory: "Inventory",
  warehouse: "Warehouse",
  recipe: "Recipe",
};

export function useAdminInboxSummary() {
  const accountId = useAuthStore((state) => state.user?.id);
  return useQuery({
    queryKey: ["admin-inbox", accountId, "summary"],
    queryFn: ({ signal }) => apiClient.get<InboxSummary>(ADMIN_INBOX_URL + "/summary", { signal }),
    enabled: !!accountId,
    staleTime: 15_000,
    refetchInterval: 20_000,
    retry: false,
  });
}

export function approvalDetailPath(category: ApprovalCategory, id: string) {
  return `${ADMIN_INBOX_URL}/approvals/${category}/${id}`;
}

export async function submitApproval(
  selected: Approval,
  decision: "approve" | "reject",
  requestId: string,
  comment: string,
) {
  const approval = await apiClient.get<ApprovalDetail>(approvalDetailPath(selected.category, selected.id));
  if (!approval.can_review || approval.status !== "pending" || (decision === "reject" && approval.can_reject === false)) {
    throw new Error("This request is no longer available for your review. Refresh the approval inbox.");
  }
  switch (approval.category) {
    case "inventory":
      return apiClient.post("/admin/inventory/commands", {
        action: decision, operation_id: approval.id, request_id: requestId,
      });
    case "warehouse":
      if (!approval.location_id) throw new Error("The purchase order has no warehouse.");
      return apiClient.post(`/admin/warehouse/purchase-orders/${approval.id}/actions`, {
        action: decision, location_id: approval.location_id, request_id: requestId,
      });
    case "recipe":
      if (!approval.parent_id) throw new Error("The version has no parent recipe.");
      return apiClient.post(
        `/admin/recipes/${approval.parent_id}/versions/${approval.id}/${decision === "approve" ? "approve" : "request-changes"}`,
        { comment: comment.trim() || undefined },
      );
  }
}
