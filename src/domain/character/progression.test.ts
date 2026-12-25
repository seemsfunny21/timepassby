import { describe, expect, it } from "vitest";
import { applyExperience } from "./progression";

describe("character progression", () => {
  it("adds experience and keeps the current level below the threshold", () => {
    expect(applyExperience(0, 1, 22)).toMatchObject({ experience:22, level:1, levelsGained:0 });
  });

  it("grants levels at each 100 XP threshold", () => {
    expect(applyExperience(90, 1, 22)).toMatchObject({ experience:112, level:2, levelsGained:1 });
    expect(applyExperience(190, 2, 220)).toMatchObject({ experience:410, level:5, levelsGained:3 });
  });

  it("never lowers a legacy character level", () => {
    expect(applyExperience(0, 7, 10).level).toBe(7);
  });
});
