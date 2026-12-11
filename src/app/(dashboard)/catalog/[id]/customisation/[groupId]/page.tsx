"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CatalogPageHeader } from "@/components/catalog/catalog-page-header";
import { ModifierEditorFields } from "@/components/catalog/modifiers/modifier-editor-fields";
import { Button } from "@/components/ui/button";
import { CardEmpty, CardError } from "@/components/ui/card-states";
import { Skeleton } from "@/components/ui/skeleton";
import { CatalogApi } from "@/lib/api/catalog";
import { draftFromGroup, validateDraft } from "@/lib/catalog/modifier-editor";
import { MODIFIER_TYPE_LABEL, detailSummary } from "@/lib/catalog/modifier-groups";
import {
  isCatalogUuid,
  ProductCustomizationsApi,
  productCustomizationsHref,
  productCustomizationKeys,
  type ProductCustomization,
} from "@/lib/catalog/product-customizations";
import { useAuthStore } from "@/stores/use-auth-store";

function ProductModifierEditor({ productId, group }: { productId: string; group: ProductCustomization }) {
  const client = useQueryClient();
  const canEdit = useAuthStore((state) => state.hasRole(["SUPER_ADMIN", "ADMIN", "HQ_OPS"]));
  const [draft, setDraft] = React.useState(() => draftFromGroup(group));
  const templateGroups = useQuery({
    queryKey: ["modifier-group-templates"],
    queryFn: () => CatalogApi.getModifierGroups(),
  });
  const save = useMutation({
    mutationFn: () => ProductCustomizationsApi.save(productId, group, draft),
    onSuccess: (updated) => {
      client.setQueryData(productCustomizationKeys.detail(productId, group.id), updated);
      void client.invalidateQueries({ queryKey: productCustomizationKeys.list(productId), exact: true });
    },
  });
  const dirty = JSON.stringify(draft) !== JSON.stringify(draftFromGroup(group));
  const problems = validateDraft(draft);
  const productName = group.linkedProducts?.[0]?.name ?? "Product";

  React.useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return (
    <>
      <CatalogPageHeader activeNavTab="Customisation" breadcrumb={`Catalog / ${productName} / Customisation`}
        title={group.name}
        meta={<p className="text-body-s text-text-secondary">{MODIFIER_TYPE_LABEL[group.groupType]} · {detailSummary(group)} · {productName} only</p>}
        actions={
          <>
            <Button asChild variant="workspace" size="compact"><Link href={productCustomizationsHref(productId)}>Back</Link></Button>
            {canEdit && (
              <Button size="compact" disabled={!dirty || save.isPending || problems.length > 0} onClick={() => save.mutate()}>
                {save.isPending ? "Saving…" : "Save changes"}
              </Button>
            )}
          </>
        }
      />
      {save.error && <p role="alert" className="rounded-[12px] bg-error-surface px-4 py-3 text-body-s text-error">{save.error.message}</p>}
      {dirty && problems.length > 0 && <p role="status" className="text-body-s text-warning">{problems.join(" ")}</p>}
      <ModifierEditorFields group={group} draft={draft}
        nestable={(templateGroups.data ?? []).filter((item) => item.id !== group.id && item.groupType === "LEVEL")}
        canEdit={canEdit && !save.isPending} canEditStock={false} onChange={setDraft} />
    </>
  );
}

export default function ProductCustomizationPage({ params }: { params: Promise<{ id: string; groupId: string }> }) {
  const { id, groupId } = React.use(params);
  const enabled = isCatalogUuid(id) && isCatalogUuid(groupId);
  const query = useQuery({
    queryKey: productCustomizationKeys.detail(id, groupId),
    queryFn: () => ProductCustomizationsApi.detail(id, groupId),
    enabled,
    refetchOnWindowFocus: false,
  });

  return (
    <div className="w-full @container flex flex-col gap-6 pb-12">
      {query.data ? (
        <ProductModifierEditor key={`${id}:${groupId}:${query.data.revision}`} productId={id} group={query.data} />
      ) : (
        <>
          <CatalogPageHeader activeNavTab="Customisation" breadcrumb="Catalog / Product / Customisation"
            title="Modifier group"
            actions={<Button asChild variant="workspace" size="compact"><Link href={productCustomizationsHref(id)}>Back</Link></Button>} />
          {!enabled ? <CardEmpty icon="search" title="Modifier group unavailable" />
            : query.error ? <CardError title="Could not load customization" message={query.error.message} onRetry={() => void query.refetch()} />
            : <Skeleton className="h-[336px] rounded-[16px]" />}
        </>
      )}
    </div>
  );
}
