import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { localDb, type PendingCommandRecord } from "./database";
import { CommandOutboxService } from "./command-outbox-service";
import { CommandSyncService, type CommandSyncGateway } from "./command-sync-service";

describe("CommandSyncService", () => {
  let now: Date;
  let id: number;
  let outbox: CommandOutboxService;

  beforeEach(async () => {
    await localDb.delete();
    await localDb.open();
    now = new Date("2026-12-25T10:00:00.000Z");
    id = 0;
    outbox = new CommandOutboxService({
      now: () => new Date(now),
      createId: () => "cmd:sync-" + (++id),
      random: () => 0.5
    });
  });

  it("applies authoritative accepted results before removing their commands", async () => {
    const command = await outbox.enqueue({ profileId: "profile-1", type: "group.attack", payload: { enemyId: "e1" } });
    const gateway: CommandSyncGateway = {
      submit: vi.fn(async (commands: PendingCommandRecord[]) => commands.map((item: PendingCommandRecord) => ({
        idempotencyKey: item.id,
        status: "accepted" as const,
        response: { enemyHp: 72, serverVersion: 8 }
      })))
    };
    const applyAccepted = vi.fn(async () => undefined);
    const service = new CommandSyncService(gateway, applyAccepted, outbox);

    await expect(service.sync("profile-1")).resolves.toEqual({
      submitted: 1, accepted: 1, rejected: 0, retryScheduled: 0
    });
    expect(gateway.submit).toHaveBeenCalledOnce();
    expect(applyAccepted).toHaveBeenCalledWith(
      expect.objectContaining({ id: command.id }),
      expect.objectContaining({ idempotencyKey: command.id, response: { enemyHp: 72, serverVersion: 8 } })
    );
    expect(await localDb.outbox.get(command.id)).toBeUndefined();
  });

  it("retains definitive rejections for the player instead of retrying them", async () => {
    const command = await outbox.enqueue({ profileId: "profile-1", type: "group.invite", payload: { playerId: "p2" } });
    const service = new CommandSyncService({
      submit: async (commands) => [{ idempotencyKey: commands[0].id, status: "rejected", message: "Group is full" }]
    }, async () => undefined, outbox);

    await expect(service.sync("profile-1")).resolves.toMatchObject({ rejected: 1, retryScheduled: 0 });
    expect(await localDb.outbox.get(command.id)).toMatchObject({ status: "rejected", lastError: "Group is full" });
  });

  it("releases every claimed command after a transport failure", async () => {
    const first = await outbox.enqueue({ profileId: "profile-1", type: "group.attack", payload: { enemyId: "e1" } });
    const second = await outbox.enqueue({ profileId: "profile-1", type: "group.attack", payload: { enemyId: "e2" } });
    const service = new CommandSyncService({
      submit: async () => { throw new Error("offline"); }
    }, async () => undefined, outbox);

    await expect(service.sync("profile-1")).resolves.toMatchObject({ submitted: 2, retryScheduled: 2 });
    expect(await localDb.outbox.get(first.id)).toMatchObject({ status: "queued", lastError: "offline" });
    expect(await localDb.outbox.get(second.id)).toMatchObject({ status: "queued", lastError: "offline" });
  });

  it("retries commands with missing or duplicate acknowledgements", async () => {
    const first = await outbox.enqueue({ profileId: "profile-1", type: "group.attack", payload: { enemyId: "e1" } });
    const second = await outbox.enqueue({ profileId: "profile-1", type: "group.attack", payload: { enemyId: "e2" } });
    const service = new CommandSyncService({
      submit: async () => [
        { idempotencyKey: first.id, status: "accepted" },
        { idempotencyKey: first.id, status: "accepted" }
      ]
    }, async () => undefined, outbox);

    await expect(service.sync("profile-1")).resolves.toMatchObject({ retryScheduled: 2, accepted: 0 });
    expect(await localDb.outbox.get(first.id)).toMatchObject({ status: "queued", lastError: expect.stringContaining("duplicate") });
    expect(await localDb.outbox.get(second.id)).toMatchObject({ status: "queued", lastError: expect.stringContaining("did not include") });
  });

  it("keeps the same idempotency key if applying a server result fails", async () => {
    const command = await outbox.enqueue({ profileId: "profile-1", type: "group.attack", payload: { enemyId: "e1" } });
    const service = new CommandSyncService({
      submit: async (commands) => [{ idempotencyKey: commands[0].id, status: "accepted" }]
    }, async () => { throw new Error("local cache unavailable"); }, outbox);

    await expect(service.sync("profile-1")).resolves.toMatchObject({ retryScheduled: 1 });
    expect(await localDb.outbox.get(command.id)).toMatchObject({
      id: command.id,
      status: "queued",
      lastError: "local cache unavailable"
    });
  });

  it("does not submit commands belonging to another profile", async () => {
    await outbox.enqueue({ profileId: "profile-2", type: "group.attack", payload: { enemyId: "e2" } });
    const submit = vi.fn(async () => []);
    const service = new CommandSyncService({ submit }, async () => undefined, outbox);

    await expect(service.sync("profile-1")).resolves.toMatchObject({ submitted: 0 });
    expect(submit).not.toHaveBeenCalled();
  });
});
