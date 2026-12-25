import type { GroupCharacterSnapshot } from "../../domain/character/local-save-types";
import type { GroupJoinRequest, GroupLeaveRequest, GroupSyncGateway } from "../../application/group/group-transition-service";

export interface SupabaseGroupGatewayConfig {
  projectUrl: string;
  publishableKey: string;
  getAccessToken: () => Promise<string | null>;
  fetcher?: typeof fetch;
}

export class SupabaseGroupGateway implements GroupSyncGateway {
  private readonly fetcher: typeof fetch;

  constructor(private readonly config: SupabaseGroupGatewayConfig) {
    this.fetcher = config.fetcher ?? fetch;
  }

  private async invoke<T>(functionName: string, body: unknown): Promise<T> {
    const accessToken = await this.config.getAccessToken();
    if (!accessToken) throw new Error("A valid Time By Pass user session is required.");

    const response = await this.fetcher(
      this.config.projectUrl.replace(/\/$/, "") + "/functions/v1/" + functionName,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: this.config.publishableKey,
          Authorization: "Bearer " + accessToken
        },
        body: JSON.stringify(body)
      }
    );

    const responseBody = await response.json().catch(() => null) as { error?: string } | null;
    if (!response.ok) {
      throw new Error(responseBody?.error ?? "The group synchronization request failed.");
    }
    if (!responseBody || typeof responseBody !== "object") {
      throw new Error("The group server returned an invalid response.");
    }
    const candidate = responseBody as Record<string, unknown>;
    const character = candidate.character as Record<string, unknown> | undefined;
    if (
      !character ||
      typeof character.id !== "string" ||
      typeof character.profileId !== "string" ||
      typeof character.version !== "number" ||
      typeof character.payload !== "object" ||
      typeof candidate.membershipId !== "string" ||
      typeof candidate.serverVersion !== "number" ||
      typeof candidate.acceptedEventSequence !== "number"
    ) {
      throw new Error("The group server returned an incomplete character snapshot.");
    }
    return responseBody as unknown as T;
  }

  joinGroup(request: GroupJoinRequest): Promise<GroupCharacterSnapshot> {
    return this.invoke<GroupCharacterSnapshot>("timepassby-group-join", request);
  }

  leaveGroup(request: GroupLeaveRequest): Promise<GroupCharacterSnapshot> {
    return this.invoke<GroupCharacterSnapshot>("timepassby-group-leave", request);
  }
}