import type { JsonValue } from "../../domain/character/local-save-types";
import { localDb, type PendingCommandRecord } from "./database";

export interface EnqueueCommandInput {
  profileId: string;
  type: string;
  payload: Record<string, JsonValue>;
  expectedVersions?: Record<string, number>;
  schemaVersion?: number;
}

export interface OutboxOptions {
  now?: () => Date;
  createId?: () => string;
  random?: () => number;
}

const DEFAULT_LEASE_MS = 60_000;
const BASE_RETRY_MS = 2_000;
const MAX_RETRY_MS = 5 * 60_000;

function assertCommand(input: EnqueueCommandInput): void {
  if (!input.profileId.trim()) throw new Error("A profile ID is required.");
  if (!/^[a-z][a-z0-9._-]{1,79}$/i.test(input.type)) throw new Error("A valid command type is required.");
  if (!input.payload || typeof input.payload !== "object" || Array.isArray(input.payload)) {
    throw new Error("A command payload object is required.");
  }
  const version = input.schemaVersion ?? 1;
  if (!Number.isInteger(version) || version < 1) throw new Error("A valid command schema version is required.");
  for (const value of Object.values(input.expectedVersions ?? {})) {
    if (!Number.isInteger(value) || value < 0) throw new Error("Expected entity versions must be non-negative integers.");
  }
  JSON.stringify(input.payload);
}

function iso(date: Date): string {
  return date.toISOString();
}

function retryDelay(attempts: number, random: () => number): number {
  const exponential = Math.min(MAX_RETRY_MS, BASE_RETRY_MS * 2 ** Math.max(0, attempts - 1));
  const jitter = 0.8 + Math.max(0, Math.min(1, random())) * 0.4;
  return Math.round(exponential * jitter);
}

export class CommandOutboxService {
  private readonly now: () => Date;
  private readonly createId: () => string;
  private readonly random: () => number;

  constructor(options: OutboxOptions = {}) {
    this.now = options.now ?? (() => new Date());
    this.createId = options.createId ?? (() => "cmd:" + crypto.randomUUID());
    this.random = options.random ?? Math.random;
  }

  async enqueue(input: EnqueueCommandInput): Promise<PendingCommandRecord> {
    assertCommand(input);
    const now = iso(this.now());
    const record: PendingCommandRecord = {
      id: this.createId(),
      profileId: input.profileId,
      type: input.type,
      schemaVersion: input.schemaVersion ?? 1,
      payload: input.payload,
      expectedVersions: input.expectedVersions ?? {},
      createdAt: now,
      updatedAt: now,
      attempts: 0,
      nextAttemptAt: now,
      leaseExpiresAt: null,
      status: "queued"
    };
    await localDb.outbox.add(record);
    return record;
  }

  async list(profileId: string): Promise<PendingCommandRecord[]> {
    if (!profileId.trim()) return [];
    return localDb.outbox.where("profileId").equals(profileId).sortBy("createdAt");
  }

  async claimDue(profileId: string, limit = 10, leaseMs = DEFAULT_LEASE_MS): Promise<PendingCommandRecord[]> {
    if (!profileId.trim()) throw new Error("A profile ID is required.");
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new Error("Claim limit must be between 1 and 50.");
    if (!Number.isInteger(leaseMs) || leaseMs < 5_000 || leaseMs > 10 * 60_000) {
      throw new Error("Lease duration must be between 5 seconds and 10 minutes.");
    }
    const now = this.now();
    const nowIso = iso(now);
    const leaseExpiresAt = iso(new Date(now.getTime() + leaseMs));
    return localDb.transaction("rw", localDb.outbox, async () => {
      const records = await localDb.outbox.where("profileId").equals(profileId).toArray();
      const eligible = records
        .filter((record) =>
          (record.status === "queued" && record.nextAttemptAt <= nowIso)
          || (record.status === "sending" && record.leaseExpiresAt !== null && record.leaseExpiresAt <= nowIso)
        )
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .slice(0, limit);
      const claimed: PendingCommandRecord[] = [];
      for (const record of eligible) {
        const next = {
          ...record,
          status: "sending" as const,
          attempts: record.attempts + 1,
          updatedAt: nowIso,
          leaseExpiresAt
        };
        await localDb.outbox.put(next);
        claimed.push(next);
      }
      return claimed;
    });
  }

  async acknowledge(profileId: string, idempotencyKey: string): Promise<void> {
    await localDb.transaction("rw", localDb.outbox, async () => {
      const record = await localDb.outbox.get(idempotencyKey);
      if (!record || record.profileId !== profileId) return;
      if (record.status !== "sending") throw new Error("Only a submitted command can be acknowledged.");
      await localDb.outbox.delete(idempotencyKey);
    });
  }

  async reject(profileId: string, idempotencyKey: string, reason: string): Promise<void> {
    const message = reason.trim().slice(0, 500);
    if (!message) throw new Error("A rejection reason is required.");
    await localDb.transaction("rw", localDb.outbox, async () => {
      const record = await localDb.outbox.get(idempotencyKey);
      if (!record || record.profileId !== profileId) return;
      if (record.status !== "sending") throw new Error("Only a submitted command can be rejected.");
      await localDb.outbox.put({
        ...record,
        status: "rejected",
        updatedAt: iso(this.now()),
        leaseExpiresAt: null,
        lastError: message
      });
    });
  }

  async releaseForRetry(profileId: string, idempotencyKey: string, reason: string): Promise<void> {
    const message = reason.trim().slice(0, 500) || "Temporary synchronization failure.";
    await localDb.transaction("rw", localDb.outbox, async () => {
      const record = await localDb.outbox.get(idempotencyKey);
      if (!record || record.profileId !== profileId) return;
      if (record.status !== "sending") throw new Error("Only a submitted command can be released for retry.");
      const now = this.now();
      await localDb.outbox.put({
        ...record,
        status: "queued",
        updatedAt: iso(now),
        nextAttemptAt: iso(new Date(now.getTime() + retryDelay(record.attempts, this.random))),
        leaseExpiresAt: null,
        lastError: message
      });
    });
  }

  async cancelUnsubmitted(profileId: string, idempotencyKey: string): Promise<boolean> {
    return localDb.transaction("rw", localDb.outbox, async () => {
      const record = await localDb.outbox.get(idempotencyKey);
      if (!record || record.profileId !== profileId || record.status !== "queued" || record.attempts !== 0) {
        return false;
      }
      await localDb.outbox.delete(idempotencyKey);
      return true;
    });
  }
}

export const commandOutbox = new CommandOutboxService();
