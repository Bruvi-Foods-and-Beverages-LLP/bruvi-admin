import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useAuthStore } from "@/stores/use-auth-store";
import { CouponPageShell } from "./coupon-page-shell";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/store", () => ({ useAppDispatch: () => vi.fn() }));

it.each([["MARKETING", false], ["HQ_OPS", true]])("coupon changes for %s: %s", (role, allowed) => {
  useAuthStore.setState({ isAuthenticated: true, hasRole: (r) => [r].flat().includes(role) });
  render(<CouponPageShell crumb="B" title="BREW20" actions={<button>Pause</button>}>x</CouponPageShell>);
  expect(!!screen.queryByRole("button", { name: "Pause" })).toBe(allowed);
  expect(!!screen.queryByText("View only")).toBe(!allowed);
});
