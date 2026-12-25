import {
  refreshDailyActionPool,
  spendDailyActions,
  type DailyActionPool
} from "../../domain/actions/daily-actions";
import { getNextAthensMidnight } from "../../domain/time/athens-clock";
import { localDb } from "./database";
import { ensureNightlyBackup } from "./backup-service";

function actionPoolKey(profileId: string): string {
  return "daily-action-pool:" + profileId;
}

function modeKey(profileId: string): string {
  return "gameplay-mode:" + profileId;
}

function transitionKey(profileId: string): string {
  return "group-transition-lock:" + profileId;
}

export async function ensureDailyActionPool(profileId: string, now = new Date()): Promise<DailyActionPool> {
  if (!profileId) throw new Error("A profile ID is required for daily actions.");
  await ensureNightlyBackup(profileId, now);
  return localDb.transaction("rw", localDb.dailyActions, localDb.metadata, async () => {
    const mode = await localDb.metadata.get(modeKey(profileId));
    const transition = await localDb.metadata.get(transitionKey(profileId));
    if (mode?.value === "group" || transition?.value) {
      throw new Error("The local daily action pool is unavailable in group mode or during a transition.");
    }
    const key = actionPoolKey(profileId);
    const stored = await localDb.dailyActions.get(key);
    const refreshed = refreshDailyActionPool(stored?.value, now);
    if (!stored || refreshed !== stored.value) {
      await localDb.dailyActions.put({ key, value: refreshed });
    }
    return refreshed;
  });
}

export async function spendActions(profileId: string, amount: number, now = new Date()): Promise<DailyActionPool> {
  if (!profileId) throw new Error("A profile ID is required for daily actions.");
  await ensureNightlyBackup(profileId, now);
  return localDb.transaction("rw", localDb.dailyActions, localDb.metadata, async () => {
    const mode = await localDb.metadata.get(modeKey(profileId));
    const transition = await localDb.metadata.get(transitionKey(profileId));
    if (mode?.value === "group" || transition?.value) {
      throw new Error("Solo actions cannot be spent in group mode or during a transition.");
    }
    const key = actionPoolKey(profileId);
    const stored = await localDb.dailyActions.get(key);
    const current = refreshDailyActionPool(stored?.value, now);
    const next = spendDailyActions(current, amount, now);
    await localDb.dailyActions.put({ key, value: next });
    return next;
  });
}

export function startDailyActionResetScheduler(
  profileId: string,
  onReset: (pool: DailyActionPool) => void
): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  const schedule = () => {
    if (timer) clearTimeout(timer);
    if (stopped) return;
    const now = new Date();
    const nextReset = getNextAthensMidnight(now);
    timer = setTimeout(async () => {
      try {
        const pool = await ensureDailyActionPool(profileId, new Date());
        onReset(pool);
      } catch {
        // The next action request or app resume re-evaluates the day key.
      } finally {
        schedule();
      }
    }, Math.max(0, nextReset.getTime() - now.getTime()));
  };
  schedule();
  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
  };
}
