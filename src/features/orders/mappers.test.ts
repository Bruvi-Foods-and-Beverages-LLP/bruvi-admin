import { describe, expect, it } from "vitest";
import { computeServiceLevel, customerProfileFrom, formatDuration, serviceLevelExplanation } from "./mappers";
import type { BackendOrderDetail } from "./types";

const PLACED = "2026-12-11T09:30:00.000Z";
const at = (minutes: number, seconds = 0) =>
  new Date(Date.parse(PLACED) + minutes * 60_000 + seconds * 1000).toISOString();

const detail = (over: Partial<BackendOrderDetail> = {}) =>
  ({
    createdAt: PLACED,
    placedAt: PLACED,
    timeline: [],
    customer: {},
    ...over,
  }) as unknown as BackendOrderDetail;

describe("formatDuration", () => {
  it.each([
    [45_000, "45s"],
    [252_000, "4m 12s"],
    [3_900_000, "1h 05m"],
    [-1, "—"],
    [NaN, "—"],
  ])("%s ms → %s", (input, expected) => {
    expect(formatDuration(input)).toBe(expected);
  });
});

describe("computeServiceLevel", () => {
  it("is on track while within the promised time", () => {
    const sl = computeServiceLevel(detail({ promisedReadyAt: at(8), preparingAt: at(1) }), Date.parse(at(4)));
    expect(sl.statusText).toBe("On track");
    expect(sl.elapsedTime).toBe("4m 00s");
    expect(sl.targetTime).toBe("8m 00s");
    expect(sl.percentageSuccess).toBe(50);
    expect(sl.percentageOver).toBe(0);
    expect(sl.queueWait).toBe("1m 00s");
    expect(sl.makeTime).toBe("—");
  });

  it("splits the bar when ready late", () => {
    const sl = computeServiceLevel(
      detail({ promisedReadyAt: at(8), preparingAt: at(2), readyAt: at(10) }),
      Date.parse(at(30)),
    );
    expect(sl.statusText).toBe("Ready late");
    expect(sl.elapsedTime).toBe("10m 00s");
    expect(sl.percentageSuccess).toBe(80);
    expect(sl.percentageOver).toBe(20);
    expect(sl.makeTime).toBe("8m 00s");
    expect(serviceLevelExplanation(detail({ promisedReadyAt: at(8), readyAt: at(10) }))).toBe(
      "Ready 2m 00s after the promised time.",
    );
  });

  it("says so when there is no promised time", () => {
    const d = detail();
    expect(computeServiceLevel(d, Date.parse(at(3))).statusText).toBe("No promised time");
    expect(serviceLevelExplanation(d)).toBe("No promised ready time was set for this order.");
  });
});

describe("customerProfileFrom", () => {
  it("never invents customer values", () => {
    const p = customerProfileFrom(detail({ customerName: "Asha" } as Partial<BackendOrderDetail>));
    expect(p).toMatchObject({
      name: "Asha",
      initials: "AS",
      phone: "No phone on file",
      tier: null,
      points: null,
      totalOrders: null,
      lifetimeSpend: null,
      note: null,
    });
  });

  it("masks a known phone", () => {
    const p = customerProfileFrom(
      detail({ customer: { id: "u1", name: "Ravi", phone: "+91 98765 43210", memberSince: "Mar 2026" } }),
    );
    expect(p.phone).toBe("+91 ••••• 43210 · since Mar 2026");
  });
});
