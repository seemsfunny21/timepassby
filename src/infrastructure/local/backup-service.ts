import type { LocalBackup } from "../../domain/character/local-save-types";
import { getBackupTargetDayKey, trimBackupHistory } from "../../domain/backup/backup-policy";
import { getNextNightlyBackupTime } from "../../domain/time/athens-clock";
import { localDb } from "./database";

const BACKUPS_TO_KEEP = 7;

function checksum(value: string): string {
  // FNV-1a detects accidental corruption; it is not a security or anti-cheat primitive.
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function backupPayload(character: LocalBackup["character"], events: LocalBackup["events"]): string {
  return JSON.stringify({ character, events });
}

export async function ensureNightlyBackup(now = new Date()): Promise<{ created: boolean; backup?: LocalBackup }> {
  return localDb.transaction("rw", localDb.characters, localDb.soloEvents, localDb.backups, async () => {
    const character = await localDb.characters.orderBy("updatedAt").last();
    if (!character || character.mode !== "solo") return { created: false };

    const previousBackups = await localDb.backups.toArray();
    const backedUpDays = new Set(previousBackups.map((item) => item.scheduledDayKey));
    const targetDayKey = getBackupTargetDayKey(now, true, backedUpDays);
    if (!targetDayKey) return { created: false };

    const events = await localDb.soloEvents.where("characterId").equals(character.id).sortBy("sequence");
    const createdAt = now.toISOString();
    const backup: LocalBackup = {
      id: "nightly:" + targetDayKey,
      scheduledDayKey: targetDayKey,
      createdAt,
      character,
      events,
      checksum: checksum(backupPayload(character, events))
    };

    await localDb.backups.put(backup);
    const retained = trimBackupHistory(await localDb.backups.toArray(), BACKUPS_TO_KEEP);
    const retainedIds = new Set(retained.map((item) => item.id));
    const removeIds = (await localDb.backups.toArray()).filter((item) => !retainedIds.has(item.id)).map((item) => item.id);
    if (removeIds.length) await localDb.backups.bulkDelete(removeIds);

    return { created: true, backup };
  });
}

export async function restoreLatestValidBackup(): Promise<LocalBackup | null> {
  return localDb.transaction("rw", localDb.characters, localDb.soloEvents, localDb.backups, async () => {
    const backups = await localDb.backups.orderBy("createdAt").reverse().toArray();
    for (const backup of backups) {
      if (checksum(backupPayload(backup.character, backup.events)) !== backup.checksum) continue;
      await localDb.characters.put(backup.character);
      await localDb.soloEvents.where("characterId").equals(backup.character.id).delete();
      if (backup.events.length) await localDb.soloEvents.bulkPut(backup.events);
      return backup;
    }
    return null;
  });
}

export function startNightlyBackupScheduler(onBackup: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;

  const schedule = () => {
    if (timer) clearTimeout(timer);
    if (stopped) return;
    const now = new Date();
    const next = getNextNightlyBackupTime(now);
    timer = setTimeout(async () => {
      await ensureNightlyBackup(new Date());
      onBackup();
      schedule();
    }, Math.max(0, next.getTime() - now.getTime()));
  };

  schedule();
  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
  };
}