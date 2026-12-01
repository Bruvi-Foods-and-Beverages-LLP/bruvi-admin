"use client";

import * as React from "react";
import {
  MOCK_DELIVERY_ORDERS,
  MOCK_DELIVERY_SETTINGS,
  MOCK_FAILED_DELIVERIES,
  MOCK_INCIDENTS,
  MOCK_PAYOUT_ROWS,
  MOCK_RIDERS,
  MOCK_ZONE_STORES,
} from "@/lib/delivery/mock-data";
import type {
  DeliveryIncident,
  DeliveryOrder,
  DeliveryRider,
  DeliverySettingsState,
  DeliveryZoneStore,
  FailedDeliveryRow,
  RiderPayoutRow,
} from "@/types/delivery";

const STORAGE_KEYS = {
  orders: "bruvi_delivery_orders_v1",
  riders: "bruvi_delivery_riders_v1",
  zones: "bruvi_delivery_zones_v1",
  settings: "bruvi_delivery_settings_v1",
  incidents: "bruvi_delivery_incidents_v1",
  payoutApproved: "bruvi_delivery_payout_approved_v1",
};

function readSession<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeSession<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function useDeliveryOrdersVM() {
  const [orders, setOrders] = React.useState<DeliveryOrder[]>(MOCK_DELIVERY_ORDERS);

  React.useEffect(() => {
    setOrders(readSession(STORAGE_KEYS.orders, MOCK_DELIVERY_ORDERS));
  }, []);

  const assignRider = React.useCallback(
    (orderId: string, riderName: string) => {
      setOrders((prev) => {
        const next = prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                rider: riderName,
                stage: "Picked up" as const,
                stageMeta: "Picked up",
                atRisk: false,
                riskReason: undefined,
                etaLabel: "10:12 am",
              }
            : o,
        );
        writeSession(STORAGE_KEYS.orders, next);
        return next;
      });
    },
    [],
  );

  return { orders, assignRider };
}

export function useDeliveryRidersVM() {
  const [riders, setRiders] = React.useState<DeliveryRider[]>(MOCK_RIDERS);

  React.useEffect(() => {
    setRiders(readSession(STORAGE_KEYS.riders, MOCK_RIDERS));
  }, []);

  const addRider = React.useCallback((rider: DeliveryRider) => {
    setRiders((prev) => {
      const next = [rider, ...prev];
      writeSession(STORAGE_KEYS.riders, next);
      return next;
    });
  }, []);

  return { riders, addRider };
}

export function useDeliveryZonesVM() {
  const [stores, setStores] = React.useState<DeliveryZoneStore[]>(MOCK_ZONE_STORES);

  React.useEffect(() => {
    setStores(readSession(STORAGE_KEYS.zones, MOCK_ZONE_STORES));
  }, []);

  const updateStore = React.useCallback(
    (id: string, patch: Partial<DeliveryZoneStore>) => {
      setStores((prev) => {
        const next = prev.map((s) => (s.id === id ? { ...s, ...patch } : s));
        writeSession(STORAGE_KEYS.zones, next);
        return next;
      });
    },
    [],
  );

  return { stores, updateStore };
}

export function useDeliverySettingsVM() {
  const [settings, setSettings] = React.useState<DeliverySettingsState>(
    MOCK_DELIVERY_SETTINGS,
  );

  React.useEffect(() => {
    setSettings(readSession(STORAGE_KEYS.settings, MOCK_DELIVERY_SETTINGS));
  }, []);

  const updateSettings = React.useCallback(
    (patch: Partial<DeliverySettingsState>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        writeSession(STORAGE_KEYS.settings, next);
        return next;
      });
    },
    [],
  );

  const resetSettings = React.useCallback(() => {
    setSettings(MOCK_DELIVERY_SETTINGS);
    writeSession(STORAGE_KEYS.settings, MOCK_DELIVERY_SETTINGS);
  }, []);

  return { settings, updateSettings, resetSettings };
}

export function useDeliveryPayoutsVM() {
  const [rows] = React.useState<RiderPayoutRow[]>(MOCK_PAYOUT_ROWS);
  const [approved, setApproved] = React.useState(false);

  React.useEffect(() => {
    setApproved(readSession(STORAGE_KEYS.payoutApproved, false));
  }, []);

  const approvePayoutRun = React.useCallback(() => {
    setApproved(true);
    writeSession(STORAGE_KEYS.payoutApproved, true);
  }, []);

  return { rows, approved, approvePayoutRun };
}

export function useDeliveryIncidentsVM() {
  const [incidents, setIncidents] = React.useState<DeliveryIncident[]>(MOCK_INCIDENTS);
  const [failedDeliveries] = React.useState<FailedDeliveryRow[]>(
    MOCK_FAILED_DELIVERIES,
  );

  React.useEffect(() => {
    setIncidents(readSession(STORAGE_KEYS.incidents, MOCK_INCIDENTS));
  }, []);

  const resolveIncident = React.useCallback((id: string) => {
    setIncidents((prev) => {
      const next = prev.map((inc) =>
        inc.id === id ? { ...inc, status: "closed" as const } : inc,
      );
      writeSession(STORAGE_KEYS.incidents, next);
      return next;
    });
  }, []);

  const addIncident = React.useCallback((inc: DeliveryIncident) => {
    setIncidents((prev) => {
      const next = [inc, ...prev];
      writeSession(STORAGE_KEYS.incidents, next);
      return next;
    });
  }, []);

  return { incidents, failedDeliveries, resolveIncident, addIncident };
}
