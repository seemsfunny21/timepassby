import { COMMON_MAP_UNLOCK_AT, STARTING_JOURNEY_ROUTE } from "./journey-route";

const REQUIRED_LANDMARKS = STARTING_JOURNEY_ROUTE.filter((location) => location.id !== "homeland").length;

export interface StarterQuestProgress {
  id: string;
  title: string;
  description: string;
  movesCompleted: number;
  movesRequired: number;
  landmarksDiscovered: number;
  landmarksRequired: number;
  completed: boolean;
}

export function getStarterQuestProgress(value: unknown): StarterQuestProgress {
  const journey = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const rawMoves = typeof journey.movesCompleted === "number" && Number.isFinite(journey.movesCompleted)
    ? Math.floor(journey.movesCompleted)
    : 0;
  const movesCompleted = Math.max(0, Math.min(COMMON_MAP_UNLOCK_AT, rawMoves));
  const discovered = Array.isArray(journey.discoveredLocationIds)
    ? new Set(journey.discoveredLocationIds.filter((id): id is string => typeof id === "string"))
    : new Set<string>();
  const landmarksDiscovered = STARTING_JOURNEY_ROUTE
    .filter((location) => location.id !== "homeland" && discovered.has(location.id)).length;

  return {
    id: "the-call-of-the-gate",
    title: "Το Κάλεσμα της Πύλης",
    description: "Ακολούθησε τα ξεχασμένα ορόσημα και βρες το πέρασμα προς τον κοινό κόσμο.",
    movesCompleted,
    movesRequired: COMMON_MAP_UNLOCK_AT,
    landmarksDiscovered,
    landmarksRequired: REQUIRED_LANDMARKS,
    completed: journey.commonMapUnlocked === true
      && movesCompleted >= COMMON_MAP_UNLOCK_AT
      && landmarksDiscovered >= REQUIRED_LANDMARKS
  };
}
