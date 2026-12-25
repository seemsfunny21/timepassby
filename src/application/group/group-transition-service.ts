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

const modeKey = (profileId: string) => "gameplay-mode:" + profileId;
const transitionKey = (profileId: string) => "group-transition-lock:" + profileId;
const membershipKey = (profileId: string) => "group-membership:" + profileId;

function newIdempotencyKey(prefix: string): string {
  return prefix + ":" + crypto.randomUUID();
}

async function beginOrResumeTransition(
  profileId: string,
  expectedMode: "solo" | "group",
  type: "joining" | "leaving"
): Promise<PendingTransition> {
  if (!profileId) throw new Error("A profile ID is required for a group transition.");
  return localDb.transaction("rw", localDb.characters, localDb.soloEvents, localDb.metadata, async () => {
    const key = transitionKey(profileId);
    const lockRecord = await localDb.metadata.get(key);
    if (lockRecord?.value) {
      const pending = lockRecord.value as PendingTransition;
      if (pending.type !== type || pending.character.profileId !== profileId) {
        throw new Error("A different group transition is already pending.");
      }
      return pending;
    }

    const modeRecord = await localDb.metadata.get(modeKey(profileId));
    const mode = modeRecord?.value === "group" ? "group" : "solo";
    if (mode !== expectedMode) throw new Error("The requested group transition is not valid in the current state.");

    const characters = await localDb.characters.where("profileId").equals(profileId).toArray();
    const character = characters.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    if (!character) throw new Error("A local character save is required before changing mode.");

    const membership = await localDb.metadata.get(membershipKey(profileId));
    const events = await localDb.soloEvents.where("characterId").equals(character.id).sortBy("sequence");
    const pending: PendingTransition = {
      type,
      idempotencyKey: newIdempotencyKey(type === "joining" ? "join" : "leave"),
      character,
      events,
      membershipId: typeof membership?.value === "string" ? membership.value : undefined,
      serverVersion: character.version
    };
    await localDb.metadata.put({ key, value: pending });
    return pending;
  });
}

async function commitServerSnapshot(snapshot: GroupCharacterSnapshot, mode: "solo" | "group"): Promise<void> {
  const profileId = snapshot.character.profileId;
  await localDb.transaction("rw", localDb.characters, localDb.soloEvents, localDb.metadata, async () => {
    const character = { ...snapshot.character, mode, version: snapshot.serverVersion };
    await localDb.characters.put(character);
    if (mode === "group") {
      await localDb.soloEvents.where("characterId").equals(character.id)
        .and((event) => event.sequence <= snapshot.acceptedEventSequence).delete();
      await localDb.metadata.put({ key: membershipKey(profileId), value: snapshot.membershipId });
    } else {
      await localDb.soloEvents.where("characterId").equals(character.id).delete();
      await localDb.metadata.delete(membershipKey(profileId));
      await localDb.metadata.put({ key: "last-solo-mutation-at:" + profileId, value: new Date().toISOString() });
    }
    await localDb.metadata.put({ key: modeKey(profileId), value: mode });
    await localDb.metadata.delete(transitionKey(profileId));
  });
}

export class GroupTransitionService {
  constructor(private readonly gateway: GroupSyncGateway) {}

  async joinGroup(profileId: string): Promise<GroupCharacterSnapshot> {
    const pending = await beginOrResumeTransition(profileId, "solo", "joining");
    const snapshot = await this.gateway.joinGroup({
      idempotencyKey: pending.idempotencyKey,
      character: pending.character,
      events: pending.events
    });
    const lastSequence = pending.events.at(-1)?.sequence ?? 0;
    if (
      snapshot.character.id !== pending.character.id ||
      snapshot.character.profileId !== profileId ||
      !snapshot.membershipId ||
      snapshot.acceptedEventSequence !== lastSequence ||
      snapshot.serverVersion < pending.character.version
    ) {
      throw new Error("The server did not confirm a complete, valid character import.");
    }
    await commitServerSnapshot(snapshot, "group");
    return snapshot;
  }

  async leaveGroup(profileId: string): Promise<GroupCharacterSnapshot> {
    const pending = await beginOrResumeTransition(profileId, "group", "leaving");
    if (!pending.membershipId) throw new Error("The server-confirmed group membership is missing.");
    const snapshot = await this.gateway.leaveGroup({
      idempotencyKey: pending.idempotencyKey,
      membershipId: pending.membershipId,
      serverVersion: pending.serverVersion
    });
    if (
      snapshot.character.id !== pending.character.id ||
      snapshot.character.profileId !== profileId ||
      snapshot.membershipId !== pending.membershipId ||
      snapshot.serverVersion < pending.serverVersion
    ) {
      throw new Error("The server did not return the final authoritative character snapshot.");
    }
    await commitServerSnapshot(snapshot, "solo");
    return snapshot;
  }
}
