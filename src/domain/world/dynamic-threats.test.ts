import { describe, expect, it } from "vitest";
import { getDynamicPatrol, isPatrolActive } from "./dynamic-threats";

describe("dynamic patrols", () => {
  it("returns the same patrol within a world time window", () => {
    const first = getDynamicPatrol(new Date("2026-12-25T10:01:00.000Z"));
    const second = getDynamicPatrol(new Date("2026-12-25T10:19:00.000Z"));
    expect(second).toEqual(first);
  });

  it("expires a patrol at the end of its world window", () => {
    const patrol = getDynamicPatrol(new Date("2026-12-25T10:01:00.000Z"));
    if (!patrol) return;
    expect(isPatrolActive(patrol, new Date("2026-12-25T10:19:00.000Z"))).toBe(true);
    expect(isPatrolActive(patrol, new Date("2026-12-25T10:21:00.000Z"))).toBe(false);
  });
});
