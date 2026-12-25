import { describe, expect, it } from "vitest";
import { getStarterQuestProgress } from "./starter-quest";

describe("starter quest progress", () => {
  it("starts with both objectives untouched", () => {
    expect(getStarterQuestProgress(undefined)).toMatchObject({
      id: "the-call-of-the-gate",
      movesCompleted: 0,
      movesRequired: 24,
      landmarksDiscovered: 0,
      landmarksRequired: 6,
      completed: false
    });
  });

  it("counts only known discovered landmarks and clamps movement progress", () => {
    expect(getStarterQuestProgress({
      movesCompleted: 30,
      discoveredLocationIds: ["homeland", "first-dawn-pass", "stone-bridge", "unknown"]
    })).toMatchObject({
      movesCompleted: 24,
      landmarksDiscovered: 2,
      completed: false
    });
  });

  it("does not complete when the gate flag is set but landmarks are missing", () => {
    expect(getStarterQuestProgress({ movesCompleted: 24, commonMapUnlocked: true }).completed).toBe(false);
  });

  it("completes only after the common map gate and all landmarks are unlocked", () => {
    const progress = getStarterQuestProgress({
      movesCompleted: 24,
      discoveredLocationIds: [
        "homeland", "first-dawn-pass", "stone-bridge", "whispering-woods",
        "silvermoon-lake", "timeless-ruins", "common-world-gate"
      ],
      commonMapUnlocked: true
    });
    expect(progress.completed).toBe(true);
    expect(progress.landmarksDiscovered).toBe(6);
  });
});
