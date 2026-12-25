import {
  refreshDailyActionPool,
  spendDailyActions,
  type DailyActionPool
} from "../../domain/actions/daily-actions";
import { getNextAthensMidnight } from "../../domain/time/athens-clock";
import { localDb } from "./database";
import { ensureNightlyBackup } from "./backup-service";

const ACTION_POOL_KEY = "daily-action-pool";

export async function ensureDailyActionPool(now = new Date()): Promise<DailyActionPool> {
  await ensureNightlyBackup(now);
  return localDb.transaction("rw", localDb.dailyActions, localDb.metadata, async () => {
    const mode = await localDb.metadata.get("gameplay-mode");
    const transition = await localDb.metadata.get("group-transition-lock");
    if (mode?.value === "group" || transition?.value) {
      throw new Error("The local daily action pool is unavailable in group mode or during a transition.");
    }
    const stored = await localDb.dailyActions.get(ACTION_POOL_KEY);
    const refreshed = refreshDailyActionPool(stored?.value, now);
    if (!stored || refreshed !== stored.value) {
      await localDb.dailyActions.put({ key: ACTION_POOL_KEY, value: refreshed });
    }
    return refreshed;
  });
}

export async function spendActions(amount: number, now = new Date()): Promise<DailyActionPool> {
  await ensureNightlyBackup(now);
  return localDb.transaction("rw", localDb.dailyActions, localDb.metadata, async () => {
    const mode = await localDb.metadata.get("gameplay-mode");
    const transition = await localDb.metadata.get("group-transition-lock");
    if (mode?.value === "group" || transition?.value) {
      throw new Error("Solo actions cannot be spent in group mode or during a transition.");
    }
    const stored = await localDb.dailyActions.get(ACTION_POOL_KEY);
    const current = refreshDailyActionPool(stored?.value, now);
    const next = spendDailyActions(current, amount, now);
    await localDb.dailyActions.put({ key: ACTION_POOL_KEY, value: next });
    return next;
  });
}

export function startDailyActionResetScheduler(onReset: (pool: DailyActionPool) => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;

  const schedule = () => {
    if (timer) clearTimeout(timer);
    if (stopped) return;
    const now = new Date();
    const nextReset = getNextAthensMidnight(now);
    timer = setTimeout(async () => {
      try {
        const pool = await ensureDailyActionPool(new Date());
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