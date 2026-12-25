import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { createLocalCharacter } from "../character/create-local-character";
import { localDb } from "../../infrastructure/local/database";
import { ensureDailyActionPool } from "../../infrastructure/local/daily-action-service";
import { advanceSoloJourney } from "./advance-solo-journey";

describe("advanceSoloJourney", () => {
  beforeEach(async () => {
    await localDb.delete();
    await localDb.open();
  });

  it("spends one daily action and reveals a landmark every fourth move", async () => {
    const now = new Date("2026-12-25T10:00:00.000Z");
    await createLocalCharacter({ profileId: "profile-1", name: "Arion Vale", raceId: "human", classId: "warrior", now });

    let result = await advanceSoloJourney("profile-1", now);
    expect(result.movesCompleted).toBe(1);
    expect(result.revealedLocation).toBeNull();

    for (let move = 2; move <= 4; move += 1) {
      result = await advanceSoloJourney("profile-1", now);
    }

    expect(result.movesCompleted).toBe(4);
    expect(result.revealedLocation?.id).toBe("first-dawn-pass");
    expect(result.character.payload.journey).toMatchObject({
      movesCompleted: 4,
      currentLocationId: "first-dawn-pass",
      discoveredLocationIds: ["homeland", "first-dawn-pass"]
    });
    expect((await ensureDailyActionPool("profile-1", now)).remaining).toBe(20);
    expect(await localDb.soloEvents.toArray().then((events) => events.filter((event) => event.type === "journey.step").length)).toBe(4);
  });

  it("unlocks the common map on the 24th move and blocks further personal steps", async () => {
    const now = new Date("2026-12-25T10:00:00.000Z");
    await createLocalCharacter({ profileId: "profile-1", name: "Arion Vale", raceId: "elf", classId: "mage", now });

    let result;
    for (let move = 0; move < 24; move += 1) {
      result = await advanceSoloJourney("profile-1", now);
    }

    expect(result?.commonMapUnlocked).toBe(true);
    expect(result?.movesCompleted).toBe(24);
    expect(result?.currentLocation.id).toBe("common-world-gate");
    expect((await ensureDailyActionPool("profile-1", now)).remaining).toBe(0);
    await expect(advanceSoloJourney("profile-1", now)).rejects.toThrow("Ο κοινός χάρτης έχει ήδη ξεκλειδωθεί");
  });

  it("does not change journey progress if the daily action pool is empty", async () => {
    const now = new Date("2026-12-25T10:00:00.000Z");
    await createLocalCharacter({ profileId: "profile-1", name: "Arion Vale", raceId: "dwarf", classId: "archer", now });
    const { spendActions } = await import("../../infrastructure/local/daily-action-service");
    await spendActions("profile-1", 24, now);

    await expect(advanceSoloJourney("profile-1", now)).rejects.toThrow();
    const saved = await localDb.characters.where("profileId").equals("profile-1").first();
    expect(saved?.payload.journey).toMatchObject({ movesCompleted: 0 });
  });
});
