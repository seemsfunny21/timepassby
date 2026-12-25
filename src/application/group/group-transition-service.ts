import type { CharacterSave, GroupCharacterSnapshot, SoloEvent } from "../../domain/character/local-save-types";
import { localDb } from "../../infrastructure/local/database";

export interface GroupJoinRequest {
  idempotencyKey: string;
  character: CharacterSave;
  events: SoloEvent[];
}

export interface GroupLeaveRequest {
  idempotencyKey: string;
  membershipId: string;
  serverVersion: number;
}

export interface GroupSyncGateway {
  joinGroup(request: GroupJoinRequest): Promise<GroupCharacterSnapshot>;
  leaveGroup(request: GroupLeaveRequest): Promise<GroupCharacterSnapshot>;
}

interface PendingTransition {
  type: "joining" | "leaving";
  idempotencyKey: string;
  character: CharacterSave;
  events: SoloEvent[];
  membershipId?: string;
  serverVersion: number;
}

const MODE_KEY = "gameplay-mode";
const TRANSITION_LOCK_KEY = "group-transition-lock";
const MEMBERSHIP_KEY = "group-membership";

function newIdempotencyKey(prefix: string): string {
  return prefix + ":" + crypto.randomUUID();
}

async function beginOrResumeTransition(
  expectedMode: "solo" | "group",
  type: "joining" | "leaving"
): Promise<PendingTransition> {
  return localDb.transaction("rw", localDb.characters, localDb.soloEvents, localDb.metadata, async () => {
    const lockRecord = await localDb.metadata.get(TRANSITION_LOCK_KEY);
    if (lockRecord?.value) {
      const pending = lockRecord.value as PendingTransition;
      if (pending.type !== type) throw new Error("A different group transition is already pending.");
      return pending;
    }

    const modeRecord = await localDb.metadata.get(MODE_KEY);
    const mode = modeRecord?.value === "group" ? "group" : "solo";
    if (mode !== expectedMode) throw new Error("The requested group transition is not valid in the current state.");

    const character = await localDb.characters.orderBy("updatedAt").last();
    if (!character) throw new Error("A local character save is required before changing mode.");

    const membership = await localDb.metadata.get(MEMBERSHIP_KEY);
    const events = await localDb.soloEvents.where("characterId").equals(character.id).sortBy("sequence");
    const pending: PendingTransition = {
      type,
      idempotencyKey: newIdempotencyKey(type === "joining" ? "join" : "leave"),
      character,
      events,
      membershipId: typeof membership?.value === "string" ? membership.value : undefined,
      serverVersion: character.version
    };
    await localDb.metadata.put({ key: TRANSITION_LOCK_KEY, value: pending });
    return pending;
  });
}

async function commitServerSnapshot(snapshot: GroupCharacterSnapshot, mode: "solo" | "group"): Promise<void> {
  await localDb.transaction("rw", localDb.characters, localDb.soloEvents, localDb.metadata, async () => {
    const character = { ...snapshot.character, mode, version: snapshot.serverVersion };
    await localDb.characters.put(character);
    if (mode === "group") {
      await localDb.soloEvents.where("characterId").equals(character.id)
        .and((event) => event.sequence <= snapshot.acceptedEventSequence).delete();
      await localDb.metadata.put({ key: MEMBERSHIP_KEY, value: snapshot.membershipId });
    } else {
      await localDb.soloEvents.where("characterId").equals(character.id).delete();
      await localDb.metadata.delete(MEMBERSHIP_KEY);
    }
    await localDb.metadata.put({ key: MODE_KEY, value: mode });
    if (mode === "solo") {
      await localDb.metadata.put({ key: "last-solo-mutation-at", value: new Date().toISOString() });
    }
    await localDb.metadata.delete(TRANSITION_LOCK_KEY);
  });
}

export class GroupTransitionService {
  constructor(private readonly gateway: GroupSyncGateway) {}

  async joinGroup(): Promise<GroupCharacterSnapshot> {
    const pending = await beginOrResumeTransition("solo", "joining");
    const snapshot = await this.gateway.joinGroup({
      idempotencyKey: pending.idempotencyKey,
      character: pending.character,
      events: pending.events
    });
    const lastSequence = pending.events.at(-1)?.sequence ?? 0;
    if (
      snapshot.character.id !== pending.character.id ||
      !snapshot.membershipId ||
      snapshot.acceptedEventSequence !== lastSequence ||
      snapshot.serverVersion < pending.character.version
    ) {
      throw new Error("The server did not confirm a complete, valid character import.");
    }
    await commitServerSnapshot(snapshot, "group");
    return snapshot;
  }

  async leaveGroup(): Promise<GroupCharacterSnapshot> {
    const pending = await beginOrResumeTransition("group", "leaving");
    if (!pending.membershipId) throw new Error("The server-confirmed group membership is missing.");
    const snapshot = await this.gateway.leaveGroup({
      idempotencyKey: pending.idempotencyKey,
      membershipId: pending.membershipId,
      serverVersion: pending.serverVersion
    });
    if (
      snapshot.character.id !== pending.character.id ||
      snapshot.membershipId !== pending.membershipId ||
      snapshot.serverVersion < pending.serverVersion
    ) {
      throw new Error("The server did not return the final authoritative character snapshot.");
    }
    await commitServerSnapshot(snapshot, "solo");
    return snapshot;
  }
}