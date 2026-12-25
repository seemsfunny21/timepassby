import { getAthensDayKey, getPreviousAthensDayKey, isNightlyBackupDue } from "../time/athens-clock";

export function getBackupTargetDayKey(
  now: Date,
  hasCharacter: boolean,
  backedUpDayKeys: ReadonlySet<string>,
  lastMutationDayKey?: string
): string | null {
  if (!hasCharacter) return null;
  if (isNightlyBackupDue(now)) {
    const today = getAthensDayKey(now);
    return backedUpDayKeys.has(today) ? null : today;
  }

  const previousDay = getPreviousAthensDayKey(now);
  if (!lastMutationDayKey || lastMutationDayKey > previousDay) return null;
  return backedUpDayKeys.has(lastMutationDayKey) ? null : lastMutationDayKey;
}

export function trimBackupHistory<T extends { scheduledDayKey: string; createdAt: string }>(
  backups: readonly T[],
  keep = 7
): T[] {
  return [...backups].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, Math.max(1, keep));
}