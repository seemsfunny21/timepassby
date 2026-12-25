import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { createLocalCharacter } from "../character/create-local-character";
import { localDb } from "../../infrastructure/local/database";
import { attackSoloEncounter, beginSoloEncounter, completeSoloTravel, getSoloWorldSnapshot, restSoloHero, startSoloTravel } from "./solo-world-service";
import { createWorldState } from "../../domain/world/world-state";
import type { CharacterSave } from "../../domain/character/local-save-types";

describe("solo world gameplay", () => {
  beforeEach(async () => {
    await localDb.delete();
    await localDb.open();
  });

  it("travels on connected routes without spending activity energy", async () => {
    const now = new Date("2026-12-25T10:00:00.000Z");
    await createLocalCharacter({ profileId:"world-1", name:"Arion", raceId:"human", classId:"warrior", now });
    const started = await startSoloTravel("world-1", "amber-road", now, () => 1);
    expect(started.world.travel?.toId).toBe("amber-road");
    expect(started.energy.remaining).toBe(12);

    const early = await completeSoloTravel("world-1", new Date(now.getTime() + 59_000));
    expect(early.world.currentLocationId).toBe("homeland");

    const arrived = await completeSoloTravel("world-1", new Date(now.getTime() + 60_000));
    expect(arrived.world.currentLocationId).toBe("amber-road");
    expect(arrived.world.travel).toBeNull();
    expect(arrived.world.discoveredLocationIds).toContain("amber-road");
    expect(arrived.energy.remaining).toBe(12);
  });


  it("can trigger a warned ambush when a risky route is chosen", async () => {
    const now = new Date("2026-12-25T10:00:00.000Z");
    await createLocalCharacter({ profileId:"world-6", name:"Arion", raceId:"human", classId:"warrior", now });
    const started = await startSoloTravel("world-6", "amber-road", now, () => 0);
    expect(started.world.travel?.ambushEnemyId).toBe("road-bandit");
    const arrived = await completeSoloTravel("world-6", new Date(now.getTime() + 60_000));
    expect(arrived.world.currentLocationId).toBe("amber-road");
    expect(arrived.world.battle?.enemyId).toBe("road-bandit");
    expect(arrived.energy.remaining).toBe(10);
  });

  it("rejects travel to a non-adjacent location", async () => {
    const now = new Date("2026-12-25T10:00:00.000Z");
    await createLocalCharacter({ profileId:"world-2", name:"Arion", raceId:"human", classId:"warrior", now });
    await expect(startSoloTravel("world-2", "wolf-den", now)).rejects.toThrow("δεν συνδέεται");
  });

  it("charges energy once when a battle starts and awards rewards on victory", async () => {
    const now = new Date("2026-12-25T10:00:00.000Z");
    await createLocalCharacter({ profileId:"world-3", name:"Arion", raceId:"human", classId:"warrior", now });
    await startSoloTravel("world-3", "amber-road", now, () => 1);
    await completeSoloTravel("world-3", new Date(now.getTime() + 60_000));
    await startSoloTravel("world-3", "whispering-woods", new Date(now.getTime() + 60_000));
    await completeSoloTravel("world-3", new Date(now.getTime() + 180_000));

    const started = await beginSoloEncounter("world-3", new Date(now.getTime() + 180_000));
    expect(started.energy.remaining).toBe(10);
    expect(started.world.battle?.enemyId).toBe("wood-wolf");

    let outcome = "ongoing";
    let result = started;
    for (let round = 0; round < 8 && outcome === "ongoing"; round += 1) {
      const attack = await attackSoloEncounter("world-3", new Date(now.getTime() + 181_000 + round * 1000));
      outcome = attack.outcome;
      result = attack.snapshot;
    }
    expect(outcome).toBe("victory");
    expect(result.world.battle).toBeNull();
    expect(result.world.gold).toBeGreaterThan(0);
    expect(result.character.payload.experience).toBe(22);
    expect(result.world.materials["Δέρμα θηρίου"]).toBe(1);
    expect(result.energy.remaining).toBe(10);
  });


  it("permanently seals a lair after its alpha enemy is defeated", async () => {
    const now = new Date("2026-12-25T10:00:00.000Z");
    await createLocalCharacter({ profileId:"world-5", name:"Arion", raceId:"human", classId:"warrior", now });
    await startSoloTravel("world-5", "amber-road", now, () => 1);
    await completeSoloTravel("world-5", new Date(now.getTime() + 60_000));
    await startSoloTravel("world-5", "whispering-woods", new Date(now.getTime() + 60_000));
    await completeSoloTravel("world-5", new Date(now.getTime() + 180_000));
    await startSoloTravel("world-5", "wolf-den", new Date(now.getTime() + 180_000));
    await completeSoloTravel("world-5", new Date(now.getTime() + 300_000));
    await beginSoloEncounter("world-5", new Date(now.getTime() + 300_000));

    let outcome = "ongoing";
    for (let round = 0; round < 8 && outcome === "ongoing"; round += 1) {
      outcome = (await attackSoloEncounter("world-5", new Date(now.getTime() + 301_000 + round * 1000))).outcome;
    }
    expect(outcome).toBe("victory");

    const sealed = await (await import("./solo-world-service")).transformSoloLair("world-5", new Date(now.getTime() + 310_000));
    expect(sealed.world.lairStates["wolf-den"]).toBe("sealed");
    expect(sealed.world.materials["Κυνόδοντας άλφα"]).toBe(0);
    expect(sealed.energy.remaining).toBe(8);
    await expect(beginSoloEncounter("world-5", new Date(now.getTime() + 311_000))).rejects.toThrow("μετασχηματιστεί μόνιμα");
  });


  it("restores health at a safe settlement for one activity energy", async () => {
    const now = new Date("2026-12-25T10:00:00.000Z");
    const character = await createLocalCharacter({ profileId:"world-7", name:"Arion", raceId:"human", classId:"warrior", now });
    const world = { ...createWorldState(), heroHealth:40 };
    await localDb.characters.put({ ...character, version:character.version + 1, payload:{ ...character.payload, worldState:world as unknown as CharacterSave["payload"][string] } });
    const rested = await restSoloHero("world-7", now);
    expect(rested.world.heroHealth).toBe(100);
    expect(rested.energy.remaining).toBe(11);
  });

  it("keeps the existing legacy journey payload intact", async () => {
    const now = new Date("2026-12-25T10:00:00.000Z");
    await createLocalCharacter({ profileId:"world-4", name:"Arion", raceId:"elf", classId:"mage", now });
    const before = await getSoloWorldSnapshot("world-4", now);
    expect(before.character.payload.journey).toBeDefined();
    await startSoloTravel("world-4", "amber-road", now);
    const saved = await localDb.characters.where("profileId").equals("world-4").first();
    expect(saved?.payload.journey).toEqual(before.character.payload.journey);
  });
});
