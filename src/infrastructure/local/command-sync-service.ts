import type { JsonValue } from "../../domain/character/local-save-types";
import type { PendingCommandRecord } from "./database";
import { CommandOutboxService, commandOutbox } from "./command-outbox-service";

export interface CommandSyncResult {
  idempotencyKey: string;
  status: "accepted" | "rejected";
  message?: string;
  response?: Record<string, JsonValue>;
}

export interface CommandSyncGateway {
  submit(commands: PendingCommandRecord[]): Promise<CommandSyncResult[]>;
}

export interface CommandSyncSummary {
  submitted: number;
  accepted: number;
  rejected: number;
  retryScheduled: number;
}

export type ApplyAcceptedCommand = (
  command: PendingCommandRecord,
  result: CommandSyncResult
) => Promise<void>;

export class CommandSyncService {
  constructor(
    private readonly gateway: CommandSyncGateway,
    private readonly applyAccepted: ApplyAcceptedCommand,
    private readonly outbox: CommandOutboxService = commandOutbox
  ) {}

  async sync(profileId: string, batchSize = 10): Promise<CommandSyncSummary> {
    const commands = await this.outbox.claimDue(profileId, batchSize);
    const summary: CommandSyncSummary = {
      submitted: commands.length,
      accepted: 0,
      rejected: 0,
      retryScheduled: 0
    };
    if (commands.length === 0) return summary;

    let results: CommandSyncResult[];
    try {
      results = await this.gateway.submit(commands);
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Temporary synchronization failure.";
      for (const command of commands) {
        await this.outbox.releaseForRetry(profileId, command.id, reason);
        summary.retryScheduled += 1;
      }
      return summary;
    }

    const grouped = new Map<string, CommandSyncResult[]>();
    for (const result of results) {
      const current = grouped.get(result.idempotencyKey) ?? [];
      current.push(result);
      grouped.set(result.idempotencyKey, current);
    }

    for (const command of commands) {
      const matches = grouped.get(command.id) ?? [];
      if (matches.length !== 1) {
        await this.outbox.releaseForRetry(
          profileId,
          command.id,
          matches.length === 0
            ? "The server response did not include this command."
            : "The server returned duplicate acknowledgements for this command."
        );
        summary.retryScheduled += 1;
        continue;
      }

      const result = matches[0];
      if (result.status === "rejected") {
        await this.outbox.reject(profileId, command.id, result.message ?? "The server rejected this command.");
        summary.rejected += 1;
        continue;
      }
      if (result.status !== "accepted") {
        await this.outbox.releaseForRetry(profileId, command.id, "The server returned an unknown command status.");
        summary.retryScheduled += 1;
        continue;
      }

      try {
        await this.applyAccepted(command, result);
        await this.outbox.acknowledge(profileId, command.id);
        summary.accepted += 1;
      } catch (error) {
        const reason = error instanceof Error ? error.message : "The accepted result could not be applied locally.";
        await this.outbox.releaseForRetry(profileId, command.id, reason);
        summary.retryScheduled += 1;
      }
    }

    return summary;
  }
}
