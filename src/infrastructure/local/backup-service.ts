import type { LocalBackup } from "../../domain/character/local-save-types";
import { createDailyActionPool, refreshDailyActionPool } from "../../domain/actions/daily-actions";
import { getBackupTargetDayKey, trimBackupHistory } from "../../domain/backup/backup-policy";
import { getNextNightlyBackupTime, getAthensDayKey } from "../../domain/time/athens-clock";
import { localDb } from "./database";

const BACKUPS_TO_KEEP = 7;

function actionPoolKey(profileId: string): string {
  return "daily-action-pool:" + profileId;
}

function lastMutationKey(profileId: string): string {
  return "last-solo-mutation-at:" + profileId;
}

function checksum(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function backupPayload(backup: Pick<LocalBackup, "profileId" | "character" | "events" | "dailyActions">): string {
  return JSON.stringify({
    profileId: backup.profileId,
    character: backup.character,
    events: backup.events,
    dailyActions: backup.dailyActions
  });
}

export async function ensureNightlyBackup(
  profileId: string,
  now = new Date()
): Promise<{ created: boolean; backup?: LocalBackup }> {
  if (!profileId) throw new Error("A profile ID is required for a local backup.");
  return localDb.transaction(
    "rw",
    localDb.characters,
    localDb.soloEvents,
    localDb.backups,
    localDb.dailyActions,
    localDb.metadata,
    async () => {
      const character = (await localDb.characters.where("profileId").equals(profileId).toArray())
        .filter((item) => item.mode === "solo")
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
      if (!character) return { created: false };

      const previousBackups = await localDb.backups.where("profileId").equals(profileId).toArray();
      const backedUpDays = new Set(previousBackups.map((item) => item.scheduledDayKey));
      const lastMutation = await localDb.metadata.get(lastMutationKey(profileId));
      const lastMutationDayKey = typeof lastMutation?.value === "string"
        ? getAthensDayKey(new Date(lastMutation.value))
        : undefined;
      const targetDayKey = getBackupTargetDayKey(now, true, backedUpDays, lastMutationDayKey);
      if (!targetDayKey) return { created: false };

      const events = await localDb.soloEvents.where("characterId").equals(character.id).sortBy("sequence");
      const storedPool = await localDb.dailyActions.get(actionPoolKey(profileId));
      const todayKey = getAthensDayKey(now);
      const dailyActions = storedPool?.value
        ? (targetDayKey === todayKey
          ? refreshDailyActionPool(storedPool.value, now)
          : storedPool.value)
        : createDailyActionPool(now);
      await localDb.dailyActions.put({ key: actionPoolKey(profileId), value: dailyActions });

      const createdAt = now.toISOString();
      const backupBase = {
        id: "nightly:" + profileId + ":" + targetDayKey,
        profileId,
        scheduledDayKey: targetDayKey,
        createdAt,
        character,
        events,
        dailyActions
      };
      const backup: LocalBackup = { ...backupBase, checksum: checksum(backupPayload(backupBase)) };
      await localDb.backups.put(backup);

      const retained = trimBackupHistory(
        await localDb.backups.where("profileId").equals(profileId).toArray(),
        BACKUPS_TO_KEEP
      );
      const retainedIds = new Set(retained.map((item) => item.id));
      const removeIds = (await localDb.backups.where("profileId").equals(profileId).toArray())
        .filter((item) => !retainedIds.has(item.id))
        .map((item) => item.id);
      if (removeIds.length) await localDb.backups.bulkDelete(removeIds);
      return { created: true, backup };
    }
  );
}

export async function restoreLatestValidBackup(profileId: string): Promise<LocalBackup | null> {
  if (!profileId) throw new Error("A profile ID is required to restore a local backup.");
  return localDb.transaction(
    "rw",
    localDb.characters,
    localDb.soloEvents,
    localDb.backups,
    localDb.dailyActions,
    async () => {
      const backups = await localDb.backups.where("profileId").equals(profileId).toArray();
      backups.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      for (const backup of backups) {
        if (checksum(backupPayload(backup)) !== backup.checksum) continue;
        if (backup.character.profileId !== profileId) continue;
        await localDb.characters.put(backup.character);
        await localDb.soloEvents.where("characterId").equals(backup.character.id).delete();
        if (backup.events.length) await localDb.soloEvents.bulkPut(backup.events);
        await localDb.dailyActions.put({ key: actionPoolKey(profileId), value: backup.dailyActions });
        return backup;
      }
      return null;
    }
  );
}

export function startNightlyBackupScheduler(profileId: string, onBackup: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  const schedule = () => {
    if (timer) clearTimeout(timer);
    if (stopped) return;
    const now = new Date();
    const next = getNextNightlyBackupTime(now);
    timer = setTimeout(async () => {
      try {
        await ensureNightlyBackup(profileId, new Date());
        onBackup();
      } catch {
        // The next app launch or scheduled run retries a missed backup.
      } finally {
        schedule();
      }
    }, Math.max(0, next.getTime() - now.getTime()));
  };
  schedule();
  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
  };
}

export function getBackupDayForDisplay(date = new Date()): string {
  return getAthensDayKey(date);
}
