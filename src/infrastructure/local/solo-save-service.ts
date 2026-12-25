import { getAthensDayKey } from "../../domain/time/athens-clock";
import type { CharacterSave, SoloEvent } from "../../domain/character/local-save-types";
import { refreshDailyActionPool, spendDailyActions } from "../../domain/actions/daily-actions";
import { ensureNightlyBackup } from "./backup-service";
import { localDb } from "./database";

const MODE_KEY = "gameplay-mode";
const TRANSITION_LOCK_KEY = "group-transition-lock";
const ACTION_POOL_KEY = "daily-action-pool";

export class SoloModeUnavailableError extends Error {
  constructor() {
    super("Solo saving is blocked while the character is in group mode or a transition is pending.");
    this.name = "SoloModeUnavailableError";
  }
}

export async function getGameplayMode(): Promise<"solo" | "group"> {
  const record = await localDb.metadata.get(MODE_KEY);
  return record?.value === "group" ? "group" : "solo";
}

export async function getLocalCharacter(): Promise<CharacterSave | undefined> {
  return localDb.characters.orderBy("updatedAt").last();
}

export async function saveSoloMutation(input: {
  character: CharacterSave;
  event: Omit<SoloEvent, "sequence" | "createdAt" | "dayKey">;
  actionCost?: number;
  now?: Date;
}): Promise<CharacterSave> {
  const now = input.now ?? new Date();
  if (input.event.characterId !== input.character.id) {
    throw new Error("The solo event must belong to the character being saved.");
  }
  if (input.actionCost !== undefined && (!Number.isInteger(input.actionCost) || input.actionCost < 0)) {
    throw new RangeError("Action cost must be a non-negative integer.");
  }
  await ensureNightlyBackup(now);

  return localDb.transaction(
    "rw",
    localDb.characters,
    localDb.soloEvents,
    localDb.metadata,
    localDb.dailyActions,
    async () => {
      const mode = await localDb.metadata.get(MODE_KEY);
      const lock = await localDb.metadata.get(TRANSITION_LOCK_KEY);
      if (mode?.value === "group" || lock?.value) throw new SoloModeUnavailableError();

      const duplicate = await localDb.soloEvents.get(input.event.id);
      if (duplicate) {
        const saved = await localDb.characters.get(input.character.id);
        if (saved) return saved;
      }

      const current = await localDb.characters.get(input.character.id);
      if (current && current.version > input.character.version) {
        throw new Error("The local character save is newer than the submitted mutation.");
      }

      if (input.actionCost && input.actionCost > 0) {
        const storedPool = await localDb.dailyActions.get(ACTION_POOL_KEY);
        const pool = refreshDailyActionPool(storedPool?.value, now);
        const nextPool = spendDailyActions(pool, input.actionCost, now);
        await localDb.dailyActions.put({ key: ACTION_POOL_KEY, value: nextPool });
      }

      const previousEvents = await localDb.soloEvents
        .where("characterId")
        .equals(input.character.id)
        .sortBy("sequence");
      const sequence = (previousEvents.at(-1)?.sequence ?? 0) + 1;
      const character: CharacterSave = {
        ...input.character,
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
      await localDb.metadata.put({ key: "last-solo-mutation-at", value: now.toISOString() });
      await localDb.metadata.put({ key: MODE_KEY, value: "solo" });
      return character;
    }
  );
}