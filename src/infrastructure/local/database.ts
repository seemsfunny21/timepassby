import Dexie, { type EntityTable } from "dexie";
import type { CharacterSave, LocalBackup, SoloEvent } from "../../domain/character/local-save-types";
import type { DailyActionPool } from "../../domain/actions/daily-actions";

export interface MetaRecord<T = unknown> {
  key: string;
  value: T;
}

export interface GroupCacheRecord {
  id: string;
  version: number;
  payload: Record<string, unknown>;
  updatedAt: string;
}

export interface PendingCommandRecord {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  createdAt: string;
  status: "pending" | "sent";
}

class TimeByPassDatabase extends Dexie {
  characters!: EntityTable<CharacterSave, "id">;
  soloEvents!: EntityTable<SoloEvent, "id">;
  backups!: EntityTable<LocalBackup, "id">;
  metadata!: EntityTable<MetaRecord, "key">;
  dailyActions!: EntityTable<MetaRecord<DailyActionPool>, "key">;
  groupCache!: EntityTable<GroupCacheRecord, "id">;
  outbox!: EntityTable<PendingCommandRecord, "id">;

  constructor() {
    super("time-by-pass");
    this.version(1).stores({
      characters: "id, profileId, mode, updatedAt",
      soloEvents: "id, characterId, sequence, createdAt, dayKey",
      backups: "id, scheduledDayKey, createdAt",
      metadata: "key",
      dailyActions: "key",
      groupCache: "id, version, updatedAt",
      outbox: "id, type, createdAt, status"
    });
    this.version(2).stores({
      characters: "id, profileId, mode, updatedAt, [profileId+updatedAt]",
      soloEvents: "id, characterId, sequence, createdAt, dayKey",
      backups: "id, profileId, scheduledDayKey, createdAt, [profileId+createdAt]",
      metadata: "key",
      dailyActions: "key",
      groupCache: "id, version, updatedAt",
      outbox: "id, type, createdAt, status"
    }).upgrade(async (transaction) => {
      const characters = await transaction.table("characters").toArray() as CharacterSave[];
      const latestCharacter = [...characters].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];

      const backups = await transaction.table("backups").toArray() as Array<LocalBackup & { profileId?: string }>;
      for (const backup of backups) {
        const profileId = backup.profileId || backup.character?.profileId;
        if (!profileId) continue;
        const nextId = "nightly:" + profileId + ":" + backup.scheduledDayKey;
        await transaction.table("backups").put({ ...backup, id: nextId, profileId });
        if (backup.id !== nextId) await transaction.table("backups").delete(backup.id);
      }

      if (latestCharacter?.profileId) {
        const profileId = latestCharacter.profileId;
        const metadata = transaction.table("metadata");
        for (const key of ["gameplay-mode", "group-transition-lock", "group-membership", "last-solo-mutation-at"]) {
          const previous = await metadata.get(key);
          const nextKey = key + ":" + profileId;
          if (previous && !(await metadata.get(nextKey))) {
            await metadata.put({ key: nextKey, value: previous.value });
          }
          if (previous) await metadata.delete(key);
        }

        const dailyActions = transaction.table("dailyActions");
        const oldPool = await dailyActions.get("daily-action-pool");
        const nextPoolKey = "daily-action-pool:" + profileId;
        if (oldPool && !(await dailyActions.get(nextPoolKey))) {
          await dailyActions.put({ key: nextPoolKey, value: oldPool.value });
        }
        if (oldPool) await dailyActions.delete("daily-action-pool");
      }
    });
  }
}

export const localDb = new TimeByPassDatabase();
