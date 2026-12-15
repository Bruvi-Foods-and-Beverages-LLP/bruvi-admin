import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CampaignMessageEditor } from "./campaign-message-editor";

const setup = () => {
  const props = {
    title: "T", onTitleChange: vi.fn(), body: "B", onBodyChange: vi.fn(), deepLink: "/menu", onDeepLinkChange: vi.fn(),
    imageUrl: "", onImageUrlChange: vi.fn(), onInsertToken: vi.fn(),
  };
  render(<CampaignMessageEditor {...props} audienceLabel="Lapsed" audienceCount={1234} />);
  return props;
};

describe("CampaignMessageEditor", () => {
  it("shows the real audience and no made-up campaign facts", () => {
    setup();
    expect(screen.getByText(/Lapsed · 1,234 customers/)).toBeInTheDocument();
    expect(screen.queryByText(/1,12,600|diwali|WhatsApp|UTM|184 KB/i)).not.toBeInTheDocument();
  });

  it("takes an image address and an app screen", () => {
    const props = setup();
    fireEvent.change(screen.getByLabelText("Image address"), { target: { value: "https://cdn.example/a.png" } });
    expect(props.onImageUrlChange).toHaveBeenCalledWith("https://cdn.example/a.png");
    fireEvent.change(screen.getByLabelText("Opens in the app"), { target: { value: "/cart" } });
    expect(props.onDeepLinkChange).toHaveBeenCalledWith("/cart");
  });
});
