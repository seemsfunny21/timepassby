import { getAthensDayKey } from "../time/athens-clock";

export const DAILY_ACTIVITY_ENERGY = 12;

export interface ActivityEnergy {
  dayKey: string;
  remaining: number;
  maximum: typeof DAILY_ACTIVITY_ENERGY;
  updatedAt: string;
}

export function createActivityEnergy(now: Date): ActivityEnergy {
  return { dayKey: getAthensDayKey(now), remaining: DAILY_ACTIVITY_ENERGY, maximum: DAILY_ACTIVITY_ENERGY, updatedAt: now.toISOString() };
}

export function refreshActivityEnergy(current: ActivityEnergy | undefined, now: Date): ActivityEnergy {
  if (!current || current.dayKey !== getAthensDayKey(now)) return createActivityEnergy(now);
  return current;
}

export function spendActivityEnergy(current: ActivityEnergy, cost: number, now: Date): ActivityEnergy {
  if (!Number.isInteger(cost) || cost <= 0) throw new RangeError("Το κόστος ενέργειας πρέπει να είναι θετικός ακέραιος.");
  if (current.remaining < cost) throw new Error("Δεν έχεις αρκετή ενέργεια δραστηριοτήτων για αυτή την ενέργεια.");
  return { ...current, remaining: current.remaining - cost, updatedAt: now.toISOString() };
}
