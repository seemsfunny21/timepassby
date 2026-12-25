import { describe, expect, it } from "vitest";
import { createActivityEnergy, refreshActivityEnergy, spendActivityEnergy } from "./activity-energy";

describe("activity energy", () => {
  it("starts with the daily capacity", () => {
    const pool = createActivityEnergy(new Date("2026-12-25T10:00:00.000Z"));
    expect(pool.remaining).toBe(12);
    expect(pool.maximum).toBe(12);
  });

  it("spends activity energy without changing the daily key", () => {
    const now = new Date("2026-12-25T10:00:00.000Z");
    const next = spendActivityEnergy(createActivityEnergy(now), 2, now);
    expect(next.remaining).toBe(10);
    expect(next.dayKey).toBe(createActivityEnergy(now).dayKey);
  });

  it("refills at the next Athens calendar day", () => {
    const before = createActivityEnergy(new Date("2026-12-25T21:59:00.000Z"));
    const after = refreshActivityEnergy(before, new Date("2026-12-25T22:01:00.000Z"));
    expect(after.remaining).toBe(12);
    expect(after.dayKey).not.toBe(before.dayKey);
  });

  it("rejects spending beyond the available balance", () => {
    const now = new Date("2026-12-25T10:00:00.000Z");
    expect(() => spendActivityEnergy(createActivityEnergy(now), 13, now)).toThrow("Δεν έχεις αρκετή ενέργεια");
  });
});
