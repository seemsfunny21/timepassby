import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { localDb } from "../../infrastructure/local/database";
import { getLocalCharacter } from "../../infrastructure/local/solo-save-service";
import { createLocalCharacter } from "./create-local-character";

describe("createLocalCharacter", () => {
  beforeEach(async () => {
    await localDb.delete();
    await localDb.open();
  });

  it("creates a level-one character locally with a versioned profile and empty equipment", async () => {
    const character = await createLocalCharacter({
      profileId: "profile-1",
      name: "  Arion   Vale ",
      raceId: "elf",
      classId: "archer",
      now: new Date("2026-12-25T10:00:00.000Z")
    });

    expect(character).toMatchObject({
      profileId: "profile-1",
      version: 1,
      mode: "solo",
      payload: {
        schemaVersion: 1,
        catalogVersion: 1,
        name: "Arion Vale",
        raceId: "elf",
        classId: "archer",
        level: 1,
        experience: 0,
        attributes: { strength: 10, vitality: 10, endurance: 10, agility: 10, intelligence: 10, wisdom: 10, luck: 10 }
      }
    });
    expect(await localDb.soloEvents.count()).toBe(1);
    expect(await getLocalCharacter("profile-1")).toMatchObject({ id: character.id });
  });

  it("prevents a second character for the same account", async () => {
    await createLocalCharacter({ profileId: "profile-1", name: "First Hero", raceId: "human", classId: "warrior" });
    await expect(createLocalCharacter({
      profileId: "profile-1",
      name: "Second Hero",
      raceId: "dwarf",
      classId: "mage"
    })).rejects.toThrow("already has a character");
    expect(await localDb.characters.where("profileId").equals("profile-1").count()).toBe(1);
  });

  it("keeps characters isolated between two accounts in the same browser database", async () => {
    const first = await createLocalCharacter({ profileId: "profile-1", name: "First Hero", raceId: "human", classId: "warrior" });
    const second = await createLocalCharacter({ profileId: "profile-2", name: "Second Hero", raceId: "dwarf", classId: "mage" });

    expect((await getLocalCharacter("profile-1"))?.id).toBe(first.id);
    expect((await getLocalCharacter("profile-2"))?.id).toBe(second.id);
  });

  it("rejects invalid names and unknown race/class IDs", async () => {
    await expect(createLocalCharacter({ profileId: "profile-1", name: "A", raceId: "human", classId: "warrior" }))
      .rejects.toThrow("2–20");
    await expect(createLocalCharacter({ profileId: "profile-1", name: "Valid Name", raceId: "unknown", classId: "warrior" }))
      .rejects.toThrow("φυλή");
    await expect(createLocalCharacter({ profileId: "profile-1", name: "Valid Name", raceId: "human", classId: "unknown" }))
      .rejects.toThrow("κλάση");
  });
});
