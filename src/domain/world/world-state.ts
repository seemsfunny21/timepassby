import type { ActivityEnergy } from "../actions/activity-energy";

export interface ActiveTravel {
  fromId: string;
  toId: string;
  startedAt: string;
  arrivesAt: string;
  ambushEnemyId?: string | null;
}

export interface ActiveBattle {
  locationId: string;
  enemyId: string;
  enemyHealth: number;
  heroHealth: number;
  startedAt: string;
  source?: "fixed" | "lair" | "patrol";
}

export interface WorldState {
  schemaVersion: 1;
  currentLocationId: string;
  discoveredLocationIds: string[];
  travel: ActiveTravel | null;
  battle: ActiveBattle | null;
  heroHealth: number;
  lairCooldowns: Record<string, string>;
  lairStates: Record<string, "active" | "sealed" | "destroyed" | "liberated">;
  dynamicPatrol: { locationId: string; enemyId: string; expiresAt: string } | null;
  materials: Record<string, number>;
  gold: number;
}

export function createWorldState(): WorldState {
  return {
    schemaVersion: 1,
    currentLocationId: "homeland",
    discoveredLocationIds: ["homeland", "amber-road", "whispering-woods", "old-shrine"],
    travel: null,
    battle: null,
    heroHealth: 100,
    lairCooldowns: {},
    lairStates: {},
    dynamicPatrol: null,
    materials: {},
    gold: 0
  };
}

export function readWorldState(value: unknown): WorldState {
  if (!value || typeof value !== "object" || Array.isArray(value)) return createWorldState();
  const record = value as Record<string, unknown>;
  const defaults = createWorldState();
  return {
    schemaVersion: 1,
    currentLocationId: typeof record.currentLocationId === "string" ? record.currentLocationId : defaults.currentLocationId,
    discoveredLocationIds: Array.isArray(record.discoveredLocationIds)
      ? [...new Set(record.discoveredLocationIds.filter((item): item is string => typeof item === "string"))]
      : defaults.discoveredLocationIds,
    travel: record.travel && typeof record.travel === "object" ? record.travel as ActiveTravel : null,
    battle: record.battle && typeof record.battle === "object" ? record.battle as ActiveBattle : null,
    heroHealth: typeof record.heroHealth === "number" && Number.isFinite(record.heroHealth) ? Math.max(0, Math.min(100, record.heroHealth)) : 100,
    lairCooldowns: record.lairCooldowns && typeof record.lairCooldowns === "object" ? record.lairCooldowns as Record<string, string> : {},
    lairStates: record.lairStates && typeof record.lairStates === "object" ? record.lairStates as Record<string, "active" | "sealed" | "destroyed" | "liberated"> : {},
    dynamicPatrol: record.dynamicPatrol && typeof record.dynamicPatrol === "object" ? record.dynamicPatrol as { locationId: string; enemyId: string; expiresAt: string } : null,
    materials: record.materials && typeof record.materials === "object" ? record.materials as Record<string, number> : {},
    gold: typeof record.gold === "number" && Number.isFinite(record.gold) ? Math.max(0, record.gold) : 0
  };
}

export function readActivityEnergy(value: unknown): ActivityEnergy | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const record = value as Record<string, unknown>;
  if (typeof record.dayKey !== "string" || typeof record.remaining !== "number") return undefined;
  return {
    dayKey: record.dayKey,
    remaining: Math.max(0, Math.min(12, Math.floor(record.remaining))),
    maximum: 12,
    updatedAt: typeof record.updatedAt === "string" ? record.updatedAt : new Date(0).toISOString()
  };
}
