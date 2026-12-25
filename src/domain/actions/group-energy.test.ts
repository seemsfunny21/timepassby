import { describe, expect, it } from "vitest";
import { applyGroupEnergyEntry, createGroupEnergy, payForGroupActivity, refreshGroupEnergy } from "./group-energy";

describe("group energy ledger", () => {
  it("creates a shared reserve with a daily baseline grant", () => {
    const ledger = createGroupEnergy(new Date("2026-12-25T10:00:00.000Z"), { capacity:100, dailyBaseline:20 });
    expect(ledger.balance).toBe(20);
    expect(ledger.entries[0].kind).toBe("daily-grant");
  });

  it("adds a daily baseline once and respects capacity", () => {
    const start = createGroupEnergy(new Date("2026-12-25T10:00:00.000Z"), { capacity:25, dailyBaseline:20 });
    const first = refreshGroupEnergy({ ...start, balance:20 }, new Date("2026-12-25T22:01:00.000Z"));
    expect(first.balance).toBe(25);
    expect(refreshGroupEnergy(first, new Date("2026-12-25T23:00:00.000Z"))).toBe(first);
  });

  it("records spends, rewards and idempotent retries", () => {
    const now = new Date("2026-12-25T10:00:00.000Z");
    const start = createGroupEnergy(now, { capacity:100, dailyBaseline:20 });
    const spent = applyGroupEnergyEntry(start, { id:"battle-1", kind:"spent", amount:5, memberId:"member-1", reason:"Ομαδική μάχη", createdAt:now.toISOString() });
    expect(spent.balance).toBe(15);
    expect(applyGroupEnergyEntry(spent, { id:"battle-1", kind:"spent", amount:5, memberId:"member-1", reason:"Ομαδική μάχη", createdAt:now.toISOString() })).toBe(spent);
    const earned = applyGroupEnergyEntry(spent, { id:"reward-1", kind:"earned", amount:8, memberId:"member-2", reason:"Ομαδική αποστολή", createdAt:now.toISOString() });
    expect(earned.balance).toBe(23);
  });

  it("does not allow a group to spend more than its shared reserve", () => {
    const now = new Date("2026-12-25T10:00:00.000Z");
    const start = createGroupEnergy(now, { capacity:100, dailyBaseline:20 });
    expect(() => applyGroupEnergyEntry(start, { id:"battle-2", kind:"spent", amount:21, memberId:"member-1", reason:"Ομαδική μάχη", createdAt:now.toISOString() })).toThrow("Δεν υπάρχει αρκετή");
  });
});
