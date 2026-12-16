"use client";

import * as React from "react";
import { Check, Copy, QrCode, RefreshCw, X } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  fetchStoreDevices,
  generatePairingCode,
  setAddDeviceModalOpen,
} from "@/store/slices/store-devices-slice";
import { ActivePairingCode, StoreDeviceType } from "@/types/store-devices";
import { cn } from "@/lib/utils/cn";

interface AddDeviceModalProps {
  storeIdOrCode: string;
  storeName: string;
  defaultType?: StoreDeviceType;
}

const DEVICE_TYPES: {
  value: StoreDeviceType;
  label: string;
  subtitle: string;
  defaultCode: string;
  surfaceName: string;
}[] = [
  {
    value: "KDS",
    label: "KDS",
    subtitle: "Kitchen display",
    defaultCode: "KDS-IND-BAR1",
    surfaceName: "BRUVI KDS",
  },
  {
    value: "POS",
    label: "POS",
    subtitle: "iPad",
    defaultCode: "POS-IND-01",
    surfaceName: "BRUVI POS",
  },
  {
    value: "KIOSK",
    label: "Kiosk",
    subtitle: "Self-order",
    defaultCode: "KSK-IND-K1",
    surfaceName: "BRUVI Kiosk",
  },
  {
    value: "PRINTER",
    label: "Printer",
    subtitle: "Receipt / label",
    defaultCode: "PRN-01",
    surfaceName: "BRUVI Printer",
  },
];

function formatCountdown(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = String(seconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export function AddDeviceModal({
  storeIdOrCode,
  storeName,
  defaultType = "KDS",
}: AddDeviceModalProps) {
  const dispatch = useAppDispatch();
  const isOpen = useAppSelector((state) => state.storeDevices.isAddModalOpen);
  const data = useAppSelector((state) =>
    state.storeDevices.data?.storeId === storeIdOrCode ? state.storeDevices.data : null,
  );
  const isGenerating = useAppSelector((state) => state.storeDevices.isGenerating);

  const stations = data?.stations ?? [];

  const initialPreset =
    DEVICE_TYPES.find((t) => t.value === defaultType) ?? DEVICE_TYPES[0];

  const [deviceType, setDeviceType] = React.useState<StoreDeviceType>(initialPreset.value);
  const [deviceName, setDeviceName] = React.useState(initialPreset.defaultCode);
  const [selectedStationId, setSelectedStationId] = React.useState<string>("");
  const [customStation, setCustomStation] = React.useState<string>("Counter 1");
  const [issuedCode, setIssuedCode] = React.useState<(ActivePairingCode & {
    deviceId: string;
    previousActivation: string | null | undefined;
  }) | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const [showQr, setShowQr] = React.useState(false);
  const [remainingSeconds, setRemainingSeconds] = React.useState(15 * 60);

  // Sync default station when stations load
  React.useEffect(() => {
    if (!selectedStationId && stations.length > 0) {
      setSelectedStationId(stations[0].id);
    }
  }, [stations, selectedStationId]);

  const trackedDevice = data?.devices.find((device) => device.id === issuedCode?.deviceId);
  const isPaired = Boolean(
    issuedCode && trackedDevice?.activatedAtIso &&
    trackedDevice.activatedAtIso !== issuedCode.previousActivation &&
    !trackedDevice.pendingCode,
  );
  const isActiveCode = Boolean(
    issuedCode && remainingSeconds > 0 && trackedDevice?.pendingCode === issuedCode.code,
  );

  React.useEffect(() => {
    if (!isOpen || !issuedCode || isPaired) return;
    const updateRemaining = () => {
      setRemainingSeconds(Math.max(0, Math.ceil((Date.parse(issuedCode.expiresAtIso) - Date.now()) / 1000)));
    };
    updateRemaining();
    const timer = setInterval(updateRemaining, 1000);
    return () => clearInterval(timer);
  }, [isOpen, issuedCode, isPaired]);

  const waitingForPairing = isOpen && issuedCode !== null && remainingSeconds > 0 && !isPaired;
  React.useEffect(() => {
    if (!waitingForPairing) return;
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    const poll = async () => {
      await dispatch(fetchStoreDevices(storeIdOrCode));
      if (!cancelled) timer = setTimeout(poll, 2500);
    };
    timer = setTimeout(poll, 2500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [waitingForPairing, dispatch, storeIdOrCode]);

  if (!isOpen) return null;

  // A POS terminal stands at a counter, not a kitchen station.
  const isPos = deviceType === "POS";
  const selectedStationObj = isPos ? undefined : stations.find((s) => s.id === selectedStationId);
  const resolvedStationName = isPos ? customStation.trim() : (selectedStationObj?.name ?? customStation);

  const handleSelectType = (nextType: StoreDeviceType) => {
    const preset = DEVICE_TYPES.find((t) => t.value === nextType);
    if (!preset) return;
    setDeviceType(nextType);
    setDeviceName(preset.defaultCode);
    setIssuedCode(null);
    setError(null);
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isGenerating || !deviceName.trim()) return;
    setIssuedCode(null);
    setError(null);
    setShowQr(false);
    setCopied(false);
    const result = await dispatch(generatePairingCode({
      storeIdOrCode,
      deviceType,
      deviceName: deviceName.trim(),
      station: resolvedStationName,
      ...(isPos ? { counterLabel: resolvedStationName } : { stationId: selectedStationObj?.id }),
    }));
    if (generatePairingCode.fulfilled.match(result)) {
      const { pairing, pendingDevice } = result.payload;
      setRemainingSeconds(Math.max(0, Math.ceil((Date.parse(pairing.expiresAtIso) - Date.now()) / 1000)));
      setIssuedCode({ ...pairing, deviceId: pendingDevice.id, previousActivation: pendingDevice.activatedAtIso });
    } else {
      setError(result.error.message ?? "Failed to generate a pairing code.");
    }
  };

  const handleAddAnother = () => {
    setIssuedCode(null);
    setError(null);
    setShowQr(false);
    setCopied(false);
    const nextNum = (data?.devices.length ?? 0) + 1;
    const prefix = deviceType === "KDS" ? "KDS" : deviceType === "POS" ? "POS" : deviceType === "KIOSK" ? "KSK" : "PRN";
    setDeviceName(`${prefix}-${String(nextNum).padStart(2, "0")}`);
  };

  const handleCopy = async () => {
    if (!issuedCode || !isActiveCode) return;
    try {
      await navigator.clipboard.writeText(issuedCode.code);
    } catch {
      setError("Could not copy the code. Enter it manually on the device.");
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const currentSurface =
    DEVICE_TYPES.find((t) => t.value === issuedCode?.deviceType)?.surfaceName ?? "BRUVI KDS";
  const handleClose = () => {
    setIssuedCode(null);
    setError(null);
    setShowQr(false);
    setCopied(false);
    dispatch(setAddDeviceModalOpen(false));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-device-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f2340]/56 p-4"
    >
      <div className="w-full max-w-[480px] rounded-[24px] bg-surface shadow-overlay border border-border overflow-hidden animate-alert-in">
        <form onSubmit={handleGenerate} className="p-6 flex flex-col gap-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="add-device-modal-title"
                className="text-heading-m text-text"
              >
                Add a device to {storeName}
              </h2>
              <p className="text-body-s text-text-muted mt-1">
                Assign a name and station, then generate a one-time pairing code.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close modal"
              className="h-9 w-9 rounded-[10px] flex items-center justify-center text-text-muted hover:bg-gray-50 hover:text-text transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Device Type Selector */}
          <div className="flex flex-col gap-2">
            <span className="text-label text-text">Device type</span>
            <div className="grid grid-cols-4 gap-2">
              {DEVICE_TYPES.map((item) => {
                const selected = deviceType === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => handleSelectType(item.value)}
                    disabled={isGenerating || Boolean(issuedCode)}
                    className={cn(
                      "rounded-[12px] py-2.5 px-2 border text-center transition-all cursor-pointer",
                      selected
                        ? "border-primary bg-surface-brand ring-1 ring-primary"
                        : "border-border-input bg-surface hover:bg-gray-50"
                    )}
                  >
                    <div className="text-label text-text">{item.label}</div>
                    <div className="text-caption text-text-muted mt-0.5">
                      {item.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Device Name & Station */}
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-label text-text">Device name</span>
              <input
                type="text"
                value={deviceName}
                disabled={isGenerating || Boolean(issuedCode)}
                onChange={(e) => setDeviceName(e.target.value)}
                required
                className="h-11 rounded-[12px] border border-border-input bg-surface px-3.5 text-body-s font-medium text-text focus:outline-none focus:border-primary"
                placeholder="KDS-IND-BAR1"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-label text-text">{isPos ? "Counter" : "Station / Kitchen"}</span>
              {isPos ? (
                <input
                  type="text"
                  value={customStation}
                  disabled={isGenerating || Boolean(issuedCode)}
                  onChange={(e) => setCustomStation(e.target.value)}
                  required
                  maxLength={64}
                  className="h-11 rounded-[12px] border border-border-input bg-surface px-3.5 text-body-s font-medium text-text focus:outline-none focus:border-primary"
                  placeholder="Counter 1"
                />
              ) : stations.length > 0 ? (
                <select
                  value={selectedStationId}
                  disabled={isGenerating || Boolean(issuedCode)}
                  onChange={(e) => setSelectedStationId(e.target.value)}
                  className="h-11 rounded-[12px] border border-border-input bg-surface px-3.5 text-body-s font-medium text-text focus:outline-none focus:border-primary"
                >
                  {stations.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={customStation}
                  disabled={isGenerating || Boolean(issuedCode)}
                  onChange={(e) => setCustomStation(e.target.value)}
                  className="h-11 rounded-[12px] border border-border-input bg-surface px-3.5 text-body-s font-medium text-text focus:outline-none focus:border-primary"
                  placeholder="Bar 1"
                />
              )}
            </label>
          </div>

          {error && <p role="alert" className="text-body-s text-error">{error}</p>}
          {/* Activation Code Display or Generate CTA */}
          {isPaired ? (
            <p role="status" className="text-body-s font-semibold text-success">
              {trackedDevice?.code} activated{trackedDevice?.status === "ONLINE" ? " & online" : ""}
            </p>
          ) : issuedCode && isActiveCode ? (
            <div className="rounded-[16px] bg-surface-inverse p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-overline-l text-text-inverse-secondary">
                  ACTIVATION CODE
                </span>
                <span className="text-caption-bold text-warning">
                  Expires in {formatCountdown(remainingSeconds)}
                </span>
              </div>

              <div className="text-display-m tracking-wider text-white">
                {issuedCode.code}
              </div>

              {showQr && (
                <div className="rounded-[12px] bg-white p-3 flex items-center justify-between gap-3">
                  <div className="text-caption text-text">
                    <div className="font-bold">Pair {issuedCode.deviceName}</div>
                    <div className="text-text-muted mt-0.5">
                      Code: {issuedCode.code} · {issuedCode.station}
                    </div>
                  </div>
                  <div className="h-12 w-12 rounded-[8px] border border-border bg-gray-50 flex items-center justify-center text-text">
                    <QrCode className="h-7 w-7" />
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="h-9 px-3.5 rounded-[10px] border border-white/25 bg-white/10 text-label text-white hover:bg-white/15 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-success" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy code</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowQr((prev) => !prev)}
                  className="h-9 px-3.5 rounded-[10px] border border-white/25 bg-transparent text-label text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {showQr ? "Hide QR" : "Show QR"}
                </button>
                <button
                  type="submit"
                  disabled={isGenerating}
                  className="ml-auto h-9 px-3 rounded-[10px] border border-white/20 bg-transparent text-caption-bold text-text-inverse-secondary hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Regenerate</span>
                </button>
              </div>

              <div className="border-t border-white/15 pt-3 flex flex-col gap-1.5">
                <div className="flex items-center gap-2 text-body-s font-semibold text-white">
                  <span className="h-2 w-2 rounded-full bg-warning animate-pulse" />
                  <span>Waiting for activation on device</span>
                </div>
                <p className="text-caption text-text-inverse-secondary">
                  Open {currentSurface} on the device and enter this code to pair it to{" "}
                  {issuedCode.station}.
                </p>
              </div>
            </div>
          ) : (
            <button
              type="submit"
              disabled={isGenerating || !deviceName.trim()}
              className="h-11 w-full rounded-[12px] bg-surface-inverse hover:bg-navy-900 text-label font-bold text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              {isGenerating ? "Generating pairing code…" : issuedCode ? "Generate a fresh pairing code" : "Generate pairing code"}
            </button>
          )}

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 pt-1">
            {issuedCode && (
              <button
                type="button"
                onClick={handleAddAnother}
                className="h-10 px-4 rounded-[12px] border border-border-input bg-surface text-label text-text hover:bg-gray-50 transition-colors cursor-pointer"
              >
                Add another
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              className="h-10 px-5 rounded-[12px] bg-primary hover:bg-navy-900 text-label text-white transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
