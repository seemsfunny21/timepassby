import { getAthensDayKey } from "../time/athens-clock";

export const MAX_DAILY_ACTIONS = 24;

export interface DailyActionPool {
  dayKey: string;
  remaining: number;
  maximum: typeof MAX_DAILY_ACTIONS;
  updatedAt: string;
}

export function createDailyActionPool(now: Date): DailyActionPool {
  return { dayKey: getAthensDayKey(now), remaining: MAX_DAILY_ACTIONS, maximum: MAX_DAILY_ACTIONS, updatedAt: now.toISOString() };
}

export function refreshDailyActionPool(current: DailyActionPool | undefined, now: Date): DailyActionPool {
  if (!current || current.dayKey !== getAthensDayKey(now)) return createDailyActionPool(now);
  return current;
}

export function spendDailyActions(current: DailyActionPool, amount: number, now: Date): DailyActionPool {
  if (!Number.isInteger(amount) || amount <= 0) throw new RangeError("Action cost must be a positive integer.");
  if (current.remaining < amount) throw new Error("Not enough daily actions remaining.");
  return { ...current, remaining: current.remaining - amount, updatedAt: now.toISOString() };
}