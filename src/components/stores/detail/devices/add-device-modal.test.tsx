import { configureStore } from "@reduxjs/toolkit";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import storeDevicesReducer from "@/store/slices/store-devices-slice";
import type { StoreDevicesData } from "@/types/store-devices";
import { AddDeviceModal } from "./add-device-modal";

const data = {
  storeId: "IND",
  latestVersion: "v2.4.0",
  onlineCount: 0,
  totalCount: 0,
  attentionCount: 0,
  network: {},
  stations: [{ id: "st-1", name: "Bar 1 · Drinks" }],
  devices: [],
  activePairingCode: null,
} as unknown as StoreDevicesData;

function renderModal(defaultType: "POS" | "KDS", initialData = data) {
  const store = configureStore({
    reducer: { storeDevices: storeDevicesReducer },
    preloadedState: {
      storeDevices: { data: initialData, isLoading: false, isGenerating: false, isAddModalOpen: true, actionBanner: null, error: null },
    },
  });
  return render(
    <Provider store={store}>
      <AddDeviceModal storeIdOrCode="IND" storeName="BRUVI Indiranagar" defaultType={defaultType} />
    </Provider>,
  );
}

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(new Response(JSON.stringify({ message: "stop here" }), { status: 500 }));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("AddDeviceModal", () => {
  it("shows Counter field and sends counterLabel for POS", async () => {
    renderModal("POS");

    const counter = screen.getByLabelText("Counter");
    expect(counter).toHaveValue("Counter 1");
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Generate pairing code" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body).toMatchObject({ deviceType: "POS", deviceName: "POS-IND-01", counterLabel: "Counter 1" });
    expect(body).not.toHaveProperty("stationId");
  });

  it("tracks the generated terminal after the outlet's latest code changes", async () => {
    const pairing = {
      code: "ABCD-2345",
      deviceType: "POS" as const,
      deviceName: "POS-IND-01",
      station: "Counter 1",
      expiresAtIso: new Date(Date.now() + 900_000).toISOString(),
      expiresAtLabel: "Later",
    };
    const pendingDevice = {
      id: "pos-1",
      code: "POS-IND-01",
      subtitle: "POS",
      station: "Counter 1",
      status: "PENDING" as const,
      type: "POS" as const,
      statusLabel: "Waiting for activation",
      version: "1.0",
      lastSeenLabel: "Pending",
      activatedAtIso: null,
    };
    const otherPairing = { ...pairing, code: "EFGH-6789", deviceName: "POS-IND-02" };
    fetchMock
      .mockResolvedValueOnce(Response.json({ data: { pairing, pendingDevice } }))
      .mockResolvedValueOnce(Response.json({
        data: {
          ...data,
          activePairingCode: otherPairing,
          devices: [{
            ...pendingDevice,
            status: "ONLINE",
            activatedAtIso: new Date().toISOString(),
          }],
        },
      }));
    renderModal("POS", { ...data, activePairingCode: otherPairing });
    expect(screen.queryByText(otherPairing.code)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Generate pairing code" }));
    expect(await screen.findByText(pairing.code)).toBeInTheDocument();
    expect(await screen.findByText("POS-IND-01 activated & online", {}, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.queryByText(pairing.code)).toBeNull();
    expect(screen.queryByText(otherPairing.code)).toBeNull();
  });

  it("keeps the station picker for KDS", async () => {
    renderModal("KDS");
    expect(screen.getByRole("combobox")).toHaveValue("st-1");
    fireEvent.click(screen.getByRole("button", { name: "Generate pairing code" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body).toMatchObject({ deviceType: "KDS", stationId: "st-1" });
    expect(body).not.toHaveProperty("counterLabel");
  });
});
