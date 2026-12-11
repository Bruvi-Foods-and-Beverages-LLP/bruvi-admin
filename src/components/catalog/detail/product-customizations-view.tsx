"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ModifierGroupsTable } from "@/components/catalog/modifiers/modifier-group-table";
import { ModifierGroupPreview } from "@/components/catalog/modifiers/modifier-preview-card";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useAuthStore } from "@/stores/use-auth-store";
import {
  isCatalogUuid,
  ProductCustomizationsApi,
  productCustomizationHref,
  productCustomizationKeys,
} from "@/lib/catalog/product-customizations";
import type { ModifierGroupDetail } from "@/types/catalog";

export function ProductCustomizationsView({ productId, productName }: { productId: string; productName: string }) {
  const client = useQueryClient();
  const canEdit = useAuthStore((state) => state.hasRole(["SUPER_ADMIN", "ADMIN", "HQ_OPS"]));
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [removing, setRemoving] = useState<ModifierGroupDetail | null>(null);
  const query = useQuery({
    queryKey: productCustomizationKeys.list(productId),
    queryFn: () => ProductCustomizationsApi.list(productId),
    enabled: isCatalogUuid(productId),
  });
  const removal = useMutation({
    mutationFn: (groupId: string) => ProductCustomizationsApi.remove(productId, groupId),
    onSuccess: async (_, groupId) => {
      await client.invalidateQueries({ queryKey: productCustomizationKeys.list(productId) });
      if (selectedId === groupId) setSelectedId(null);
      setRemoving(null);
    },
  });
  const groups = query.data ?? [];

  return (
    <section className="@container">
      <div className="flex flex-col gap-6 @5xl:flex-row @5xl:items-start">
        <div className="w-full min-w-0 @5xl:flex-1">
          <ModifierGroupsTable
            groups={groups} loading={query.isLoading} error={query.error?.message}
            search={search} onSearch={setSearch} selectedId={selectedId} onSelect={setSelectedId}
            hrefFor={(id) => productCustomizationHref(productId, id)}
            onRetry={() => void query.refetch()} productScoped
            onRemove={canEdit ? (group) => {
              removal.reset();
              setRemoving(group);
            } : undefined}
          />
        </div>
        <ModifierGroupPreview group={groups.find((group) => group.id === selectedId) ?? groups[0]} loading={query.isLoading} />
      </div>
      {removing && (
        <ConfirmationDialog
          title={`Remove ${removing.name}?`}
          description={`This removes the group and its saved settings from ${productName}. The global group remains available to other products.`}
          confirmLabel="Remove from product"
          busy={removal.isPending}
          error={removal.error?.message}
          onCancel={() => setRemoving(null)}
          onConfirm={() => removal.mutate(removing.id)}
        />
      )}
    </section>
  );
}
