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


  it("uses explicit personal contributions when the shared reserve is insufficient", () => {
    const now = new Date("2026-12-25T10:00:00.000Z");
    const start = createGroupEnergy(now, { capacity:100, dailyBaseline:20 });
    const low = { ...start, balance:3 };
    const payment = payForGroupActivity(low, 8, "team-attack-1", [
      { memberId:"member-1", available:2 },
      { memberId:"member-2", available:5 }
    ], now);
    expect(payment.groupEnergySpent).toBe(3);
    expect(payment.ledger.balance).toBe(0);
    expect(payment.personalDeductions).toEqual([
      { memberId:"member-1", amount:2 },
      { memberId:"member-2", amount:3 }
    ]);
    expect(payment.ledger.entries.filter((entry) => entry.kind === "personal-spent")).toHaveLength(2);
  });

  it("records personal-only group payments for idempotent retries", () => {
    const now = new Date("2026-12-25T10:00:00.000Z");
    const start = createGroupEnergy(now, { capacity:100, dailyBaseline:20 });
    const empty = { ...start, balance:0 };
    const payment = payForGroupActivity(empty, 4, "team-attack-2", [{ memberId:"member-1", available:4 }], now);
    const retry = payForGroupActivity(payment.ledger, 4, "team-attack-2", [{ memberId:"member-1", available:4 }], now);
    expect(payment.personalDeductions[0].amount).toBe(4);
    expect(payment.ledger.entries.some((entry) => entry.kind === "personal-spent" && entry.memberId === "member-1")).toBe(true);
    expect(retry.personalDeductions).toEqual([]);
    expect(retry.ledger).toBe(payment.ledger);
  });

  it("does not allow a group to spend more than its shared reserve", () => {
    const now = new Date("2026-12-25T10:00:00.000Z");
    const start = createGroupEnergy(now, { capacity:100, dailyBaseline:20 });
    expect(() => applyGroupEnergyEntry(start, { id:"battle-2", kind:"spent", amount:21, memberId:"member-1", reason:"Ομαδική μάχη", createdAt:now.toISOString() })).toThrow("Δεν υπάρχει αρκετή");
  });
});
