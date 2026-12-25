import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { localDb } from "./database";
import { CommandOutboxService } from "./command-outbox-service";

describe("durable command outbox", () => {
  let now: Date;
  let id: number;
  let service: CommandOutboxService;

  beforeEach(async () => {
    await localDb.delete();
    await localDb.open();
    now = new Date("2026-12-25T10:00:00.000Z");
    id = 0;
    service = new CommandOutboxService({
      now: () => new Date(now),
      createId: () => "cmd:test-" + (++id),
      random: () => 0.5
    });
  });

  it("persists commands before sending and isolates them by profile", async () => {
    const first = await service.enqueue({
      profileId: "profile-1",
      type: "group.attack",
      payload: { enemyId: "enemy-1", skillIds: ["slash"] },
      expectedVersions: { enemy: 7 }
    });
    await service.enqueue({ profileId: "profile-2", type: "group.attack", payload: { enemyId: "enemy-2" } });

    expect(first).toMatchObject({
      id: "cmd:test-1",
      status: "queued",
      attempts: 0,
      schemaVersion: 1,
      expectedVersions: { enemy: 7 }
    });
    expect((await service.list("profile-1")).map((item) => item.id)).toEqual(["cmd:test-1"]);
    expect((await service.list("profile-2")).map((item) => item.id)).toHaveLength(1);
  });

  it("claims due commands atomically and never claims another profile's command", async () => {
    await service.enqueue({ profileId: "profile-1", type: "group.attack", payload: { enemyId: "e1" } });
    await service.enqueue({ profileId: "profile-1", type: "group.invite", payload: { playerId: "p2" } });
    await service.enqueue({ profileId: "profile-2", type: "group.attack", payload: { enemyId: "e2" } });

    const claimed = await service.claimDue("profile-1", 1);
    expect(claimed).toHaveLength(1);
    expect(claimed[0]).toMatchObject({ status: "sending", attempts: 1, profileId: "profile-1" });
    expect(await service.claimDue("profile-1")).toHaveLength(1);
    expect(await service.claimDue("profile-2")).toHaveLength(1);
  });

  it("retries a transport failure with the same idempotency key and bounded backoff", async () => {
    const command = await service.enqueue({ profileId: "profile-1", type: "group.attack", payload: { enemyId: "e1" } });
    const [claimed] = await service.claimDue("profile-1");
    await service.releaseForRetry("profile-1", claimed.id, "network lost");

    const queued = await localDb.outbox.get(command.id);
    expect(queued).toMatchObject({ id: command.id, status: "queued", attempts: 1, lastError: "network lost" });
    expect(queued?.nextAttemptAt).toBe("2026-12-25T10:00:02.000Z");

    expect(await service.claimDue("profile-1")).toHaveLength(0);
    now = new Date("2026-12-25T10:00:02.000Z");
    const retried = await service.claimDue("profile-1");
    expect(retried[0]).toMatchObject({ id: command.id, status: "sending", attempts: 2 });
  });

  it("reclaims a sending command after its lease expires without changing its idempotency key", async () => {
    const command = await service.enqueue({ profileId: "profile-1", type: "group.attack", payload: { enemyId: "e1" } });
    await service.claimDue("profile-1", 10, 5_000);
    now = new Date("2026-12-25T10:00:05.000Z");

    const reclaimed = await service.claimDue("profile-1", 10, 5_000);
    expect(reclaimed[0]).toMatchObject({ id: command.id, attempts: 2, status: "sending" });
  });

  it("removes a command only after acknowledgement and retains explicit server rejection", async () => {
    const accepted = await service.enqueue({ profileId: "profile-1", type: "group.attack", payload: { enemyId: "e1" } });
    await service.claimDue("profile-1");
    await service.acknowledge("profile-1", accepted.id);
    expect(await localDb.outbox.get(accepted.id)).toBeUndefined();

    const rejected = await service.enqueue({ profileId: "profile-1", type: "group.invite", payload: { playerId: "p2" } });
    await service.claimDue("profile-1");
    await service.reject("profile-1", rejected.id, "Membership is full");
    expect(await localDb.outbox.get(rejected.id)).toMatchObject({
      status: "rejected",
      lastError: "Membership is full",
      leaseExpiresAt: null
    });
  });

  it("allows cancellation only before the first submission", async () => {
    const pending = await service.enqueue({ profileId: "profile-1", type: "group.invite", payload: { playerId: "p2" } });
    expect(await service.cancelUnsubmitted("profile-1", pending.id)).toBe(true);

    const sent = await service.enqueue({ profileId: "profile-1", type: "group.invite", payload: { playerId: "p3" } });
    await service.claimDue("profile-1");
    expect(await service.cancelUnsubmitted("profile-1", sent.id)).toBe(false);
    expect(await localDb.outbox.get(sent.id)).toBeDefined();
  });

  it("rejects malformed command envelopes and invalid batch limits", async () => {
    await expect(service.enqueue({ profileId: "", type: "group.attack", payload: {} })).rejects.toThrow("profile ID");
    await expect(service.enqueue({ profileId: "profile-1", type: "bad type", payload: {} })).rejects.toThrow("command type");
    await expect(service.claimDue("profile-1", 0)).rejects.toThrow("between 1 and 50");
  });
});
