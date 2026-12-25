import { getAthensDayKey } from "../../domain/time/athens-clock";
import type { CharacterSave, SoloEvent } from "../../domain/character/local-save-types";
import { refreshDailyActionPool, spendDailyActions } from "../../domain/actions/daily-actions";
import { refreshActivityEnergy, spendActivityEnergy } from "../../domain/actions/activity-energy";
import { readActivityEnergy } from "../../domain/world/world-state";
import { ensureNightlyBackup } from "./backup-service";
import { localDb } from "./database";

function modeKey(profileId: string): string {
  return "gameplay-mode:" + profileId;
}

function transitionKey(profileId: string): string {
  return "group-transition-lock:" + profileId;
}

function actionPoolKey(profileId: string): string {
  return "daily-action-pool:" + profileId;
}

function lastMutationKey(profileId: string): string {
  return "last-solo-mutation-at:" + profileId;
}

export class SoloModeUnavailableError extends Error {
  constructor() {
    super("Solo saving is blocked while the character is in group mode or a transition is pending.");
    this.name = "SoloModeUnavailableError";
  }
}

export async function getGameplayMode(profileId: string): Promise<"solo" | "group"> {
  if (!profileId) throw new Error("A profile ID is required to read gameplay mode.");
  const record = await localDb.metadata.get(modeKey(profileId));
  return record?.value === "group" ? "group" : "solo";
}

export async function getLocalCharacter(profileId: string): Promise<CharacterSave | undefined> {
  if (!profileId) throw new Error("A profile ID is required to read a local character.");
  const characters = await localDb.characters.where("profileId").equals(profileId).toArray();
  return characters.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
}

export async function saveSoloMutation(input: {
  character: CharacterSave;
  event: Omit<SoloEvent, "sequence" | "createdAt" | "dayKey">;
  actionCost?: number;
  activityEnergyCost?: number;
  requireNoExistingCharacter?: boolean;
  now?: Date;
}): Promise<CharacterSave> {
  const now = input.now ?? new Date();
  const profileId = input.character.profileId;
  if (!profileId) throw new Error("A profile ID is required for a solo save.");
  if (input.event.characterId !== input.character.id) {
    throw new Error("The solo event must belong to the character being saved.");
  }
  if (input.actionCost !== undefined && (!Number.isInteger(input.actionCost) || input.actionCost < 0)) {
    throw new RangeError("Action cost must be a non-negative integer.");
  }
  if (input.activityEnergyCost !== undefined && (!Number.isInteger(input.activityEnergyCost) || input.activityEnergyCost < 0)) {
    throw new RangeError("Activity energy cost must be a non-negative integer.");
  }
  await ensureNightlyBackup(profileId, now);

  return localDb.transaction(
    "rw",
    localDb.characters,
    localDb.soloEvents,
    localDb.metadata,
    localDb.dailyActions,
    async () => {
      const mode = await localDb.metadata.get(modeKey(profileId));
      const lock = await localDb.metadata.get(transitionKey(profileId));
      if (mode?.value === "group" || lock?.value) throw new SoloModeUnavailableError();

      if (input.requireNoExistingCharacter) {
        const existingCount = await localDb.characters.where("profileId").equals(profileId).count();
        if (existingCount > 0) throw new Error("This account already has a character.");
      }

      const duplicate = await localDb.soloEvents.get(input.event.id);
      if (duplicate) {
        const saved = await localDb.characters.get(input.character.id);
        if (saved?.profileId === profileId) return saved;
      }

      const current = await localDb.characters.get(input.character.id);
      if (current && current.profileId !== profileId) {
        throw new Error("The character ID belongs to another account.");
      }
      if (current && current.version > input.character.version) {
        throw new Error("The local character save is newer than the submitted mutation.");
      }

      if (input.actionCost && input.actionCost > 0) {
        const key = actionPoolKey(profileId);
        const storedPool = await localDb.dailyActions.get(key);
        const pool = refreshDailyActionPool(storedPool?.value, now);
        const nextPool = spendDailyActions(pool, input.actionCost, now);
        await localDb.dailyActions.put({ key, value: nextPool });
      }

      let nextPayload = input.character.payload;
      if (input.activityEnergyCost && input.activityEnergyCost > 0) {
        const savedEnergy = readActivityEnergy(current?.payload.activityEnergy ?? input.character.payload.activityEnergy);
        const refreshedEnergy = refreshActivityEnergy(savedEnergy, now);
        const nextEnergy = spendActivityEnergy(refreshedEnergy, input.activityEnergyCost, now);
        nextPayload = { ...input.character.payload, activityEnergy: nextEnergy as unknown as CharacterSave["payload"][string] };
      }

      const previousEvents = await localDb.soloEvents
        .where("characterId")
        .equals(input.character.id)
        .sortBy("sequence");
      const sequence = (previousEvents.at(-1)?.sequence ?? 0) + 1;
      const character: CharacterSave = {
        ...input.character,
        payload: nextPayload,
        version: Math.max(input.character.version, current?.version ?? 0) + 1,
        mode: "solo",
        updatedAt: now.toISOString()
      };
      const event: SoloEvent = {
        ...input.event,
        sequence,
        createdAt: now.toISOString(),
        dayKey: getAthensDayKey(now)
      };

      await localDb.characters.put(character);
      await localDb.soloEvents.put(event);
      await localDb.metadata.put({ key: lastMutationKey(profileId), value: now.toISOString() });
      await localDb.metadata.put({ key: modeKey(profileId), value: "solo" });
      return character;
    }
  );
}
