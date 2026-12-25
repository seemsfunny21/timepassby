import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { localDb } from "./database";
import { ensureDailyActionPool, spendActions } from "./daily-action-service";

describe("profile-scoped daily action pools", () => {
  beforeEach(async () => {
    await localDb.delete();
    await localDb.open();
  });

  it("keeps each account's daily action pool independent", async () => {
    const now = new Date("2026-12-25T10:00:00.000Z");
    await spendActions("profile-1", 5, now);
    const first = await ensureDailyActionPool("profile-1", now);
    const second = await ensureDailyActionPool("profile-2", now);

    expect(first.remaining).toBe(19);
    expect(second.remaining).toBe(24);
  });

  it("blocks only the account that is in group mode or has a pending transition", async () => {
    await localDb.metadata.put({ key: "gameplay-mode:profile-1", value: "group" });
    await localDb.metadata.put({ key: "group-transition-lock:profile-2", value: { type: "joining" } });

    await expect(ensureDailyActionPool("profile-1")).rejects.toThrow("unavailable in group mode");
    await expect(ensureDailyActionPool("profile-2")).rejects.toThrow("unavailable in group mode");
    await expect(ensureDailyActionPool("profile-3")).resolves.toMatchObject({ remaining: 24 });
  });
});
