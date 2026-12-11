import { apiClient } from "@/lib/api/client";
import { isMultiStyle, pricePaise, type GroupDraft } from "./modifier-editor";
import type { ModifierGroupDetail } from "@/types/catalog";

export interface ProductCustomization extends ModifierGroupDetail {
  revision: number;
}

export const productCustomizationKeys = {
  list: (productId: string) => ["product-customizations", productId] as const,
  detail: (productId: string, groupId: string) => [...productCustomizationKeys.list(productId), groupId] as const,
};

const path = (productId: string) => `/admin/catalog/products/${productId}/modifier-customizations`;
export const productCustomizationHref = (productId: string, groupId: string) =>
  `/catalog/${productId}/customisation/${groupId}`;
export const productCustomizationsHref = (productId: string) => `/catalog/${productId}?tab=customisation`;
export const isCatalogUuid = (value: string) => /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);

export const ProductCustomizationsApi = {
  list: (productId: string) => apiClient.get<ProductCustomization[]>(path(productId)),
  detail: (productId: string, groupId: string) =>
    apiClient.get<ProductCustomization>(`${path(productId)}/${groupId}`),
  remove: (productId: string, groupId: string) =>
    apiClient.delete<{ success: boolean }>(`${path(productId)}/${groupId}`),
  save: (productId: string, group: ProductCustomization, draft: GroupDraft) => {
    const maxSelect = isMultiStyle(draft) ? draft.maxSelect : 1;
    return apiClient.put<ProductCustomization>(`${path(productId)}/${group.id}`, {
      revision: group.revision,
      group: {
        name: draft.name.trim(),
        displayStyle: draft.displayStyle,
        isRequired: draft.isRequired,
        minSelect: draft.isRequired ? Math.min(maxSelect, Math.max(group.minSelect, 1)) : 0,
        maxSelect,
        unitLabel: draft.unitLabel.trim() || null,
        includedQuantity: draft.includedQuantity,
        maxLength: draft.groupType === "TEXT" ? draft.maxLength : group.maxLength,
        placeholder: draft.placeholder.trim() || null,
        hint: draft.hint.trim() || null,
        isActive: draft.isActive,
      },
      options: draft.options.map((option) => ({
        id: option.id,
        name: option.name.trim(),
        detail: option.detail.trim() || null,
        pricePaise: pricePaise(option.price),
        isDefault: option.key === draft.defaultKey,
        isAvailable: option.isAvailable,
        maxQuantity: option.maxQuantity,
        nestedGroupId: option.nestedGroupId,
      })),
    });
  },
};
