import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { localDb } from "../../infrastructure/local/database";
import type { CharacterSave, GroupCharacterSnapshot, SoloEvent } from "../../domain/character/local-save-types";
import { GroupTransitionService, type GroupJoinRequest, type GroupLeaveRequest } from "./group-transition-service";

const character: CharacterSave = {
  id: "character-1",
  profileId: "profile-1",
  version: 3,
  mode: "solo",
  payload: { level: 4, xp: 125 },
  updatedAt: "2026-12-25T10:00:00.000Z"
};

const event: SoloEvent = {
  id: "event-1",
  characterId: character.id,
  sequence: 1,
  type: "move",
  payload: { from: "homeland", to: "forest" },
  createdAt: "2026-12-25T10:01:00.000Z",
  dayKey: "2026-12-25"
};

function snapshot(
  mode: "solo" | "group",
  membershipId = "membership-1",
  serverVersion = 4,
  acceptedEventSequence = 1
): GroupCharacterSnapshot {
  return {
    character: { ...character, mode, version: serverVersion },
    membershipId,
    serverVersion,
    acceptedEventSequence
  };
}

describe("GroupTransitionService", () => {
  beforeEach(async () => {
    await localDb.delete();
    await localDb.open();
    await localDb.characters.put(character);
    await localDb.soloEvents.put(event);
    await localDb.metadata.put({ key: "gameplay-mode:profile-1", value: "solo" });
  });

  it("activates group mode only after the server confirms the full local event sequence", async () => {
    const joinGroup = vi.fn(async (_request: GroupJoinRequest) => snapshot("group"));
    const leaveGroup = vi.fn(async (_request: GroupLeaveRequest) => snapshot("solo"));
    const service = new GroupTransitionService({ joinGroup, leaveGroup });

    await service.joinGroup("profile-1");

    expect(joinGroup).toHaveBeenCalledOnce();
    expect(joinGroup.mock.calls[0][0].events).toEqual([event]);
    expect(await localDb.metadata.get("gameplay-mode:profile-1")).toMatchObject({ value: "group" });
    expect(await localDb.metadata.get("group-membership:profile-1")).toMatchObject({ value: "membership-1" });
    expect(await localDb.soloEvents.count()).toBe(0);
    expect(await localDb.characters.get(character.id)).toMatchObject({ mode: "group", version: 4 });
  });

  it("keeps the solo save and reuses the same idempotency key after a failed import", async () => {
    let attempts = 0;
    const joinGroup = vi.fn(async (_request: GroupJoinRequest) => {
      attempts += 1;
      if (attempts === 1) throw new Error("temporary network failure");
      return snapshot("group");
    });
    const service = new GroupTransitionService({
      joinGroup,
      leaveGroup: vi.fn(async () => snapshot("solo"))
    });

    await expect(service.joinGroup("profile-1")).rejects.toThrow("temporary network failure");
    expect(await localDb.metadata.get("gameplay-mode:profile-1")).toMatchObject({ value: "solo" });
    expect(await localDb.soloEvents.count()).toBe(1);

    await service.joinGroup("profile-1");

    expect(joinGroup).toHaveBeenCalledTimes(2);
    expect(joinGroup.mock.calls[0][0].idempotencyKey).toBe(joinGroup.mock.calls[1][0].idempotencyKey);
    expect(await localDb.metadata.get("gameplay-mode:profile-1")).toMatchObject({ value: "group" });
  });

  it("does not enter group mode when the server acknowledges an incomplete import", async () => {
    const service = new GroupTransitionService({
      joinGroup: vi.fn(async () => snapshot("group", "membership-1", 4, 0)),
      leaveGroup: vi.fn(async () => snapshot("solo"))
    });

    await expect(service.joinGroup("profile-1")).rejects.toThrow("complete, valid character import");
    expect(await localDb.metadata.get("gameplay-mode:profile-1")).toMatchObject({ value: "solo" });
    expect(await localDb.soloEvents.count()).toBe(1);
  });

  it("resumes local solo saving only after the final server snapshot on departure", async () => {
    await localDb.metadata.put({ key: "gameplay-mode:profile-1", value: "group" });
    await localDb.metadata.put({ key: "group-membership:profile-1", value: "membership-1" });
    await localDb.characters.put({ ...character, mode: "group", version: 8 });

    const finalSnapshot: GroupCharacterSnapshot = {
      ...snapshot("solo", "membership-1", 9, 1),
      character: { ...character, mode: "solo", version: 9, payload: { level: 5, xp: 200 } }
    };
    const leaveGroup = vi.fn(async (_request: GroupLeaveRequest) => finalSnapshot);
    const service = new GroupTransitionService({
      joinGroup: vi.fn(async () => snapshot("group")),
      leaveGroup
    });

    await service.leaveGroup("profile-1");

    expect(leaveGroup).toHaveBeenCalledOnce();
    expect(await localDb.metadata.get("gameplay-mode:profile-1")).toMatchObject({ value: "solo" });
    expect(await localDb.metadata.get("group-membership:profile-1")).toBeUndefined();
    expect(await localDb.characters.get(character.id)).toMatchObject({ mode: "solo", version: 9, payload: { level: 5, xp: 200 } });
  });

  it("does not resume solo mode if the server departure confirmation fails", async () => {
    await localDb.metadata.put({ key: "gameplay-mode:profile-1", value: "group" });
    await localDb.metadata.put({ key: "group-membership:profile-1", value: "membership-1" });
    await localDb.characters.put({ ...character, mode: "group", version: 8 });
    const service = new GroupTransitionService({
      joinGroup: vi.fn(async () => snapshot("group")),
      leaveGroup: vi.fn(async () => { throw new Error("server unavailable"); })
    });

    await expect(service.leaveGroup("profile-1")).rejects.toThrow("server unavailable");
    expect(await localDb.metadata.get("gameplay-mode:profile-1")).toMatchObject({ value: "group" });
    expect(await localDb.metadata.get("group-transition-lock:profile-1")).toBeDefined();
  });
});
