import {
  refreshDailyActionPool,
  spendDailyActions,
  type DailyActionPool
} from "../../domain/actions/daily-actions";
import { localDb } from "./database";

const ACTION_POOL_KEY = "daily-action-pool";

export async function ensureDailyActionPool(now = new Date()): Promise<DailyActionPool> {
  return localDb.transaction("rw", localDb.dailyActions, async () => {
    const stored = await localDb.dailyActions.get(ACTION_POOL_KEY);
    const refreshed = refreshDailyActionPool(stored?.value, now);
    if (!stored || refreshed !== stored.value) {
      await localDb.dailyActions.put({ key: ACTION_POOL_KEY, value: refreshed });
    }
    return refreshed;
  });
}

export async function spendActions(amount: number, now = new Date()): Promise<DailyActionPool> {
  return localDb.transaction("rw", localDb.dailyActions, async () => {
    const stored = await localDb.dailyActions.get(ACTION_POOL_KEY);
    const current = refreshDailyActionPool(stored?.value, now);
    const next = spendDailyActions(current, amount, now);
    await localDb.dailyActions.put({ key: ACTION_POOL_KEY, value: next });
    return next;
  });
}