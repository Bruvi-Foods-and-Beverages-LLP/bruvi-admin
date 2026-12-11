import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  CardBodySkeleton,
  CardEmpty,
  CardError,
  CardShell,
  SkeletonBar,
  StatSkeleton,
  TableSkeletonRows,
} from "./card-states";

describe("CardShell", () => {
  it("keeps the same frame with or without a header", () => {
    const { container, rerender } = render(<CardShell title="Pilot stores" subtitle="2 of 12" actions={<button>Edit</button>}>Body</CardShell>);
    const frame = container.querySelector("section")!;
    expect(screen.getByRole("heading", { name: "Pilot stores" })).toBeInTheDocument();
    expect(screen.getByText("2 of 12")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
    expect(frame).toHaveClass("rounded-[16px]", "border");

    rerender(<CardShell padded={false}>Table</CardShell>);
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(container.querySelector("section")).toHaveClass("rounded-[16px]", "border");
    expect(screen.getByText("Table")).not.toHaveClass("p-5");
  });
});

describe("CardEmpty", () => {
  it("shows the title, the reason and a link action", () => {
    render(<CardEmpty title="No recipes yet" description="Create your first recipe." actionLabel="New recipe" actionHref="/recipes/new" />);
    expect(screen.getByText("No recipes yet")).toBeInTheDocument();
    expect(screen.getByText("Create your first recipe.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "New recipe" })).toHaveAttribute("href", "/recipes/new");
  });

  it("runs a button action, and shows no action without one", async () => {
    const onAction = vi.fn();
    const { rerender } = render(<CardEmpty title="No results" actionLabel="Clear filters" onAction={onAction} />);
    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(onAction).toHaveBeenCalledOnce();

    rerender(<CardEmpty title="No results" actionLabel="Clear filters" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("CardError", () => {
  it("is an alert with the reason and Retry", async () => {
    const onRetry = vi.fn();
    render(<CardError title="Could not load recipes" message="Server took too long" onRetry={onRetry} />);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Could not load recipes");
    expect(alert).toHaveTextContent("Server took too long");
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("works without a reason or a retry", () => {
    render(<CardError />);
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load this");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("skeletons", () => {
  it("draw rows in the real column layout", () => {
    const { container } = render(<TableSkeletonRows rows={3} columns={["w-40", "flex-1", "w-20"]} />);
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    const rows = container.querySelectorAll('[role="status"] > div');
    expect(rows).toHaveLength(3);
    expect(rows[0]!.children).toHaveLength(3);
    expect(rows[0]!.children[1]).toHaveClass("flex-1");
  });

  it("announce loading for stats and card bodies", () => {
    const { container } = render(
      <>
        <StatSkeleton inverse />
        <CardBodySkeleton lines={4} />
        <SkeletonBar className="w-10" />
      </>
    );
    expect(screen.getAllByRole("status", { name: "Loading" })).toHaveLength(2);
    expect(container.querySelectorAll(".bg-white\\/15")).toHaveLength(3);
    expect(container.querySelector(".w-10")).toHaveAttribute("aria-hidden");
  });
});
