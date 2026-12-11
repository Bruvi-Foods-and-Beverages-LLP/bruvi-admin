import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { ModifierGroupDetail } from "@/types/catalog";
import { ModifierGroupsTable } from "./modifier-group-table";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

it("shows a visible, independent actions trigger for linked modifier groups", () => {
  const group: ModifierGroupDetail = {
    id: "milk", name: "Milk", groupType: "CHOICE", minSelect: 0, maxSelect: 1,
    isRequired: false, displayOrder: 0, code: null, displayStyle: "RADIO",
    unitLabel: null, includedQuantity: 0, maxLength: null, placeholder: null,
    hint: null, isActive: true, productCount: 1, parentOptionIds: [],
    metadata: {}, modifiers: [], updatedAt: null,
  };
  const onRemove = vi.fn();
  render(
    <ModifierGroupsTable groups={[group]} loading={false} search="" selectedId={null}
      onSearch={vi.fn()} onSelect={vi.fn()} onRetry={vi.fn()} hrefFor={() => "/catalog/example"}
      productScoped onRemove={onRemove} />,
  );

  const trigger = screen.getByRole("button", { name: "Actions for Milk" });
  expect(trigger.parentElement).toHaveClass("sticky", "right-0");
  expect(trigger.querySelectorAll("circle")).toHaveLength(3);
  fireEvent.click(trigger);
  expect(push).not.toHaveBeenCalled();
  expect(onRemove).not.toHaveBeenCalled();
});
