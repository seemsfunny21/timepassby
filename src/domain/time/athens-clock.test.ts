import { describe, expect, it } from "vitest";
import { getAthensDayKey, getNextAthensMidnight, isNightlyBackupDue } from "./athens-clock";

describe("Europe/Athens game clock", () => {
  it("uses the Athens calendar date rather than UTC date", () => {
    expect(getAthensDayKey(new Date("2026-12-25T22:30:00.000Z"))).toBe("2026-12-26");
  });

  it("calculates winter midnight using the IANA timezone", () => {
    expect(getNextAthensMidnight(new Date("2026-12-25T21:00:00.000Z")).toISOString())
      .toBe("2026-12-25T22:00:00.000Z");
  });

  it("calculates summer midnight using the IANA timezone", () => {
    expect(getNextAthensMidnight(new Date("2026-06-01T20:00:00.000Z")).toISOString())
      .toBe("2026-06-01T21:00:00.000Z");
  });

  it("keeps local midnight stable across the spring DST transition", () => {
    const next = getNextAthensMidnight(new Date("2026-03-28T22:30:00.000Z"));
    expect(next.toISOString()).toBe("2026-03-29T21:00:00.000Z");
    expect(getAthensDayKey(next)).toBe("2026-03-30");
  });

  it("marks the 23:50 backup deadline in Athens time", () => {
    expect(isNightlyBackupDue(new Date("2026-12-25T21:49:00.000Z"))).toBe(false);
    expect(isNightlyBackupDue(new Date("2026-12-25T21:50:00.000Z"))).toBe(true);
  });
});