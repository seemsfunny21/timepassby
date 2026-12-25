import { describe, expect, it } from "vitest";
import { createDailyActionPool, refreshDailyActionPool, spendDailyActions } from "./daily-actions";

describe("daily action pool", () => {
  it("starts with 24 actions for the Athens calendar day", () => {
    const pool = createDailyActionPool(new Date("2026-12-25T10:00:00.000Z"));
    expect(pool.remaining).toBe(24);
    expect(pool.dayKey).toBe("2026-12-25");
  });

  it("does not refill during the same Athens day", () => {
    const first = createDailyActionPool(new Date("2026-12-25T10:00:00.000Z"));
    const spent = spendDailyActions(first, 7, new Date("2026-12-25T11:00:00.000Z"));
    const refreshed = refreshDailyActionPool(spent, new Date("2026-12-25T20:00:00.000Z"));
    expect(refreshed.remaining).toBe(17);
  });

  it("refills the pool at the next Athens midnight", () => {
    const previous = { ...createDailyActionPool(new Date("2026-12-25T10:00:00.000Z")), remaining: 2 };
    const nextDay = refreshDailyActionPool(previous, new Date("2026-12-25T22:05:00.000Z"));
    expect(nextDay.dayKey).toBe("2026-12-26");
    expect(nextDay.remaining).toBe(24);
  });

  it("rejects spending more actions than remain", () => {
    const pool = { ...createDailyActionPool(new Date()), remaining: 1 };
    expect(() => spendDailyActions(pool, 2, new Date())).toThrow("Not enough");
  });
});