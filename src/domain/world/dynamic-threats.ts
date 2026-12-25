import type { WorldEnemy } from "./world-map";

export interface DynamicPatrol {
  locationId: string;
  enemyId: string;
  expiresAt: string;
}

const PATROL_ROUTES = [
  { locationId:"amber-road", enemyId:"road-bandit" },
  { locationId:"whispering-woods", enemyId:"wood-wolf" },
  { locationId:"stone-bridge", enemyId:"road-bandit" }
] as const;

/** Stable within a 20-minute world window so refreshes cannot reroll encounters. */
export function getDynamicPatrol(now: Date): DynamicPatrol | null {
  const windowMs = 20 * 60_000;
  const bucket = Math.floor(now.getTime() / windowMs);
  let hash = (bucket * 1664525 + 1013904223) >>> 0;
  hash ^= hash >>> 16;
  if (hash % 100 >= 32) return null;
  const patrol = PATROL_ROUTES[(hash >>> 8) % PATROL_ROUTES.length];
  return {
    ...patrol,
    expiresAt: new Date((bucket + 1) * windowMs).toISOString()
  };
}

export function isPatrolActive(patrol: DynamicPatrol | null | undefined, now: Date): patrol is DynamicPatrol {
  return Boolean(patrol && new Date(patrol.expiresAt).getTime() > now.getTime());
}
