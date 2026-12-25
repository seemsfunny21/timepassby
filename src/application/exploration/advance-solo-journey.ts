import type { CharacterSave } from "../../domain/character/local-save-types";
import {
  COMMON_MAP_UNLOCK_AT,
  getJourneyRevealAtMove,
  type JourneyLocation
} from "../../domain/exploration/journey-route";
import { getLocalCharacter, getGameplayMode, saveSoloMutation } from "../../infrastructure/local/solo-save-service";

interface JourneyState {
  movesCompleted: number;
  currentLocationId: string;
  discoveredLocationIds: string[];
  commonMapUnlocked: boolean;
}

function readJourney(character: CharacterSave): JourneyState {
  const value = character.payload.journey;
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {
      movesCompleted: 0,
      currentLocationId: "homeland",
      discoveredLocationIds: ["homeland"],
      commonMapUnlocked: false
    };
  }
  const record = value as Record<string, unknown>;
  return {
    movesCompleted: Number.isInteger(record.movesCompleted) && Number(record.movesCompleted) >= 0
      ? Number(record.movesCompleted)
      : 0,
    currentLocationId: typeof record.currentLocationId === "string" ? record.currentLocationId : "homeland",
    discoveredLocationIds: Array.isArray(record.discoveredLocationIds)
      ? record.discoveredLocationIds.filter((item): item is string => typeof item === "string")
      : ["homeland"],
    commonMapUnlocked: record.commonMapUnlocked === true
  };
}

export interface AdvanceJourneyResult {
  character: CharacterSave;
  movesCompleted: number;
  currentLocation: JourneyLocation;
  revealedLocation: JourneyLocation | null;
  commonMapUnlocked: boolean;
}

export async function advanceSoloJourney(
  profileId: string,
  now = new Date()
): Promise<AdvanceJourneyResult> {
  if (!profileId) throw new Error("Απαιτείται συνδεδεμένος λογαριασμός.");
  if (await getGameplayMode(profileId) !== "solo") {
    throw new Error("Η προσωπική εξερεύνηση είναι διαθέσιμη μόνο στη solo λειτουργία.");
  }

  const current = await getLocalCharacter(profileId);
  if (!current) throw new Error("Δημιούργησε πρώτα τον χαρακτήρα σου.");

  const previous = readJourney(current);
  if (previous.commonMapUnlocked || previous.movesCompleted >= COMMON_MAP_UNLOCK_AT) {
    throw new Error("Ο κοινός χάρτης έχει ήδη ξεκλειδωθεί.");
  }

  const movesCompleted = previous.movesCompleted + 1;
  const revealedLocation = getJourneyRevealAtMove(movesCompleted);
  const discoveredLocationIds = revealedLocation
    ? [...new Set([...previous.discoveredLocationIds, revealedLocation.id])]
    : previous.discoveredLocationIds;
  const currentLocationId = revealedLocation?.id ?? previous.currentLocationId;
  const commonMapUnlocked = movesCompleted >= COMMON_MAP_UNLOCK_AT;
  const journey: JourneyState = {
    movesCompleted,
    currentLocationId,
    discoveredLocationIds,
    commonMapUnlocked
  };

  const character = await saveSoloMutation({
    character: {
      ...current,
      payload: {
        ...current.payload,
        journey
      }
    },
    actionCost: 1,
    now,
    event: {
      id: crypto.randomUUID(),
      characterId: current.id,
      type: "journey.step",
      payload: {
        moveNumber: movesCompleted,
        locationId: currentLocationId,
        revealedLocationId: revealedLocation?.id ?? null,
        commonMapUnlocked
      }
    }
  });

  return {
    character,
    movesCompleted,
    currentLocation: revealedLocation ?? {
      id: currentLocationId,
      name: currentLocationId === "homeland" ? "Η Πατρίδα" : currentLocationId,
      description: "",
      revealAtMove: 0
    },
    revealedLocation,
    commonMapUnlocked
  };
}
