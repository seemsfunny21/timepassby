import type { CharacterSave } from "../../domain/character/local-save-types";
import {
  BASE_ATTRIBUTES,
  CLASSES,
  RACES,
  type CharacterProfileData
} from "../../domain/character/character-catalog";
import { saveSoloMutation } from "../../infrastructure/local/solo-save-service";

export interface CreateLocalCharacterInput {
  profileId: string;
  name: string;
  raceId: string;
  classId: string;
  now?: Date;
}

export async function createLocalCharacter(input: CreateLocalCharacterInput): Promise<CharacterSave> {
  const profileId = input.profileId.trim();
  const name = input.name.trim().replace(/\s+/g, " ");
  const now = input.now ?? new Date();

  if (!profileId) throw new Error("Απαιτείται συνδεδεμένος λογαριασμός.");
  if (name.length < 2 || name.length > 20 || !/^[\p{L}\p{N}][\p{L}\p{N} '’\-]{1,19}$/u.test(name)) {
    throw new Error("Το όνομα πρέπει να έχει 2–20 χαρακτήρες και να περιέχει μόνο γράμματα, αριθμούς, κενά ή παύλες.");
  }
  if (!RACES.some((race) => race.id === input.raceId)) throw new Error("Μη έγκυρη φυλή.");
  if (!CLASSES.some((characterClass) => characterClass.id === input.classId)) throw new Error("Μη έγκυρη κλάση.");

  const createdAt = now.toISOString();
  const profile: CharacterProfileData = {
    schemaVersion: 1,
    catalogVersion: 1,
    name,
    raceId: input.raceId,
    classId: input.classId,
    level: 1,
    experience: 0,
    attributes: { ...BASE_ATTRIBUTES },
    activeSkillIds: [],
    equipment: {
      mainWeapon: null,
      secondaryWeapon: null,
      armor: null,
      helmet: null,
      gloves: null,
      boots: null,
      ring: null,
      amulet: null
    },
    journey: {
      movesCompleted: 0,
      currentLocationId: "homeland",
      discoveredLocationIds: ["homeland"],
      commonMapUnlocked: false
    },
    createdAt
  };

  const character: CharacterSave = {
    id: crypto.randomUUID(),
    profileId,
    version: 0,
    mode: "solo",
    payload: profile as unknown as CharacterSave["payload"],
    updatedAt: createdAt
  };

  return saveSoloMutation({
    character,
    requireNoExistingCharacter: true,
    now,
    event: {
      id: crypto.randomUUID(),
      characterId: character.id,
      type: "character.created",
      payload: {
        schemaVersion: profile.schemaVersion,
        name: profile.name,
        raceId: profile.raceId,
        classId: profile.classId,
        catalogVersion: profile.catalogVersion
      }
    }
  });
}
