import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { createLocalCharacter } from "../../application/character/create-local-character";
import { localDb } from "./database";
import { ensureNightlyBackup, restoreLatestValidBackup } from "./backup-service";

describe("profile-scoped nightly backups", () => {
  beforeEach(async () => {
    await localDb.delete();
    await localDb.open();
  });

  it("creates and restores backups only within the requested account", async () => {
    const now = new Date("2026-12-25T21:51:00.000Z");
    await createLocalCharacter({ profileId: "profile-1", name: "First Hero", raceId: "human", classId: "warrior", now });
    await createLocalCharacter({ profileId: "profile-2", name: "Second Hero", raceId: "elf", classId: "mage", now });

    const firstBackup = await ensureNightlyBackup("profile-1", now);
    const secondBackup = await ensureNightlyBackup("profile-2", now);

    expect(firstBackup.backup?.profileId).toBe("profile-1");
    expect(secondBackup.backup?.profileId).toBe("profile-2");
    expect(await localDb.backups.count()).toBe(2);

    const restored = await restoreLatestValidBackup("profile-1");
    expect(restored?.character.profileId).toBe("profile-1");
    expect(restored?.character.payload.name).toBe("First Hero");
  });

  it("does not restore another account's backup when the requested profile has none", async () => {
    await createLocalCharacter({
      profileId: "profile-1",
      name: "First Hero",
      raceId: "human",
      classId: "warrior",
      now: new Date("2026-12-25T21:51:00.000Z")
    });
    await ensureNightlyBackup("profile-1", new Date("2026-12-25T21:51:00.000Z"));

    expect(await restoreLatestValidBackup("profile-2")).toBeNull();
  });
});
