import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CustomersApi } from "@/lib/api/customers";
import type { CustomerEntity } from "@/types/customers";
import { MessageCustomerModal } from "./message-customer-modal";

vi.mock("@/lib/api/customers", () => ({ CustomersApi: { sendMessage: vi.fn() } }));
const api = vi.mocked(CustomersApi);
beforeEach(() => vi.clearAllMocks());

const send = () => {
  render(<MessageCustomerModal isOpen onClose={vi.fn()} customer={{ id: "u1", name: "Asha", code: "C1", phone: "1" } as CustomerEntity} />);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Hello" } });
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
};

describe("MessageCustomerModal", () => {
  it("sends an app notification", async () => {
    api.sendMessage.mockResolvedValue({ success: true, devices: 1 });
    send();
    expect(await screen.findByRole("status")).toHaveTextContent(/sent/i);
    expect(api.sendMessage).toHaveBeenCalledWith("u1", { channel: "push", message: "Hello" });
  });

  it("says when the customer will only see it inside the app", async () => {
    api.sendMessage.mockResolvedValue({ success: true, devices: 0 });
    send();
    expect(await screen.findByRole("status")).toHaveTextContent(/next time they open the app/i);
  });

  it("shows why it was not sent and keeps the text", async () => {
    api.sendMessage.mockRejectedValue(new Error("Notifications are switched off"));
    send();
    expect(await screen.findByRole("alert")).toHaveTextContent("Notifications are switched off");
    expect(screen.getByRole("textbox")).toHaveValue("Hello");
  });
});
