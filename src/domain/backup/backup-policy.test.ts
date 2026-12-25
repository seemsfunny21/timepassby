import { describe, expect, it } from "vitest";
import { getBackupTargetDayKey, trimBackupHistory } from "./backup-policy";

describe("nightly backup policy", () => {
  it("schedules today's backup at or after 23:50 Athens time", () => {
    expect(getBackupTargetDayKey(new Date("2026-12-25T21:50:00.000Z"), true, new Set(), "2026-12-25"))
      .toBe("2026-12-25");
  });

  it("catches up yesterday's missed backup before today's deadline", () => {
    expect(getBackupTargetDayKey(new Date("2026-12-26T08:00:00.000Z"), true, new Set(), "2026-12-25"))
      .toBe("2026-12-25");
  });

  it("does not create duplicate backups for a day", () => {
    expect(getBackupTargetDayKey(new Date("2026-12-25T22:00:00.000Z"), true, new Set(["2026-12-25"]), "2026-12-25"))
      .toBeNull();
  });

  it("does not create a backup before a character exists", () => {
    expect(getBackupTargetDayKey(new Date(), false, new Set())).toBeNull();
  });

  it("retains only the newest recovery points", () => {
    const records = Array.from({ length: 10 }, (_, index) => ({
      scheduledDayKey: String(index),
      createdAt: new Date(Date.UTC(2026, 0, index + 1)).toISOString()
    }));
    expect(trimBackupHistory(records, 7)).toHaveLength(7);
  });
});