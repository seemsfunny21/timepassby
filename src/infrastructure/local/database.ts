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
    });
  }
}

export const localDb = new TimeByPassDatabase();
