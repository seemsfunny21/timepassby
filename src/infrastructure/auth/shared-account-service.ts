export interface SharedAccountProfile {
  id: string;
  username: string;
  display_name?: string;
  displayName?: string;
  linked_apps?: string[];
}

export interface TimeByPassMembership {
  status: "active" | "suspended";
  createdAt?: string;
  updatedAt?: string;
}

export interface SharedAccountSession {
  profileToken: string;
  profile: SharedAccountProfile;
  membership: TimeByPassMembership | null;
  linkedApps: string[];
}

interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface SharedAccountServiceConfig {
  projectUrl: string;
  publishableKey: string;
  fetcher?: typeof fetch;
  storage?: KeyValueStorage | null;
}

const SESSION_KEY = "timepassby.shared-profile-token";
const TOKEN_PATTERN = /^[0-9a-f]{64}$/;

export class SharedAccountService {
  private readonly fetcher: typeof fetch;
  private readonly storage: KeyValueStorage | null;

  constructor(private readonly config: SharedAccountServiceConfig) {
    this.fetcher = config.fetcher ?? fetch;
    this.storage = config.storage === undefined
      ? (typeof window !== "undefined" ? window.sessionStorage : null)
      : config.storage;
  }

  private get baseUrl(): string {
    return this.config.projectUrl.replace(/\/$/, "");
  }

  private async request<T>(
    functionName: string,
    body: Record<string, unknown>,
    profileToken?: string
  ): Promise<T> {
    if (!this.config.projectUrl || !this.config.publishableKey) {
      throw new Error("Η σύνδεση λογαριασμού δεν έχει ρυθμιστεί.");
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      apikey: this.config.publishableKey
    };
    if (profileToken) headers.Authorization = "Bearer " + profileToken;

    const response = await this.fetcher(
      this.baseUrl + "/functions/v1/" + functionName,
      {
        method: "POST",
        headers,
        body: JSON.stringify(body)
      }
    );

    const result = await response.json().catch(() => null) as
      | (Record<string, unknown> & { error?: string })
      | null;
    if (!response.ok) {
      throw new Error(typeof result?.error === "string" ? result.error : "Η υπηρεσία λογαριασμού δεν είναι διαθέσιμη.");
    }
    if (!result || typeof result !== "object") {
      throw new Error("Η υπηρεσία λογαριασμού επέστρεψε μη έγκυρη απάντηση.");
    }
    return result as T;
  }

  private saveToken(token: string): void {
    if (!TOKEN_PATTERN.test(token)) throw new Error("Ο διακομιστής επέστρεψε μη έγκυρο token.");
    this.storage?.setItem(SESSION_KEY, token);
  }

  getStoredToken(): string | null {
    const token = this.storage?.getItem(SESSION_KEY) ?? null;
    return token && TOKEN_PATTERN.test(token) ? token : null;
  }

  async register(input: {
    username: string;
    password: string;
    firstName?: string;
    lastName?: string;
  }): Promise<SharedAccountSession> {
    const result = await this.request<{
      ok: boolean;
      profileToken: string;
      profile: SharedAccountProfile;
    }>("app-accounts", {
      action: "registerProfile",
      username: input.username,
      password: input.password,
      firstName: input.firstName ?? "",
      lastName: input.lastName ?? ""
    });
    this.saveToken(result.profileToken);
    await this.request("timepassby-account", { action: "activate" }, result.profileToken);
    return this.loadSession(result.profileToken);
  }

  async login(username: string, password: string): Promise<SharedAccountSession> {
    const result = await this.request<{
      ok: boolean;
      profileToken: string;
      profile: SharedAccountProfile;
    }>("app-accounts", { action: "login", username, password });
    this.saveToken(result.profileToken);
    return this.loadSession(result.profileToken);
  }

  async restoreSession(): Promise<SharedAccountSession | null> {
    const token = this.getStoredToken();
    if (!token) return null;
    try {
      return await this.loadSession(token);
    } catch (error) {
      if (error instanceof Error && /401|έληξε|invalid|expired/i.test(error.message)) {
        this.storage?.removeItem(SESSION_KEY);
        return null;
      }
      throw error;
    }
  }

  private async loadSession(token: string): Promise<SharedAccountSession> {
    const account = await this.request<{
      ok: boolean;
      profile: SharedAccountProfile;
    }>("app-accounts", { action: "session", profileToken: token });

    const game = await this.request<{
      ok: boolean;
      profile: SharedAccountProfile;
      membership: TimeByPassMembership | null;
      linkedApps: string[];
    }>("timepassby-account", { action: "session" }, token);

    return {
      profileToken: token,
      profile: game.profile ?? account.profile,
      membership: game.membership,
      linkedApps: Array.isArray(game.linkedApps) ? game.linkedApps : []
    };
  }

  async activateTimeByPass(): Promise<SharedAccountSession> {
    const token = this.getStoredToken();
    if (!token) throw new Error("Πρέπει πρώτα να συνδεθείς.");
    await this.request("timepassby-account", { action: "activate" }, token);
    return this.loadSession(token);
  }

  async linkExistingZeldaAccount(input: {
    name: string;
    credential: string;
    credentialType: "pin" | "password";
  }): Promise<SharedAccountSession> {
    const profileToken = this.getStoredToken();
    if (!profileToken) throw new Error("Πρέπει πρώτα να συνδεθείς στον κοινό λογαριασμό.");

    const zeldaSession = await this.request<{ playerToken: string }>(
      "zelda-account",
      {
        action: "loginZeldaPlayer",
        name: input.name.trim(),
        credential: input.credential,
        credentialType: input.credentialType
      }
    );
    if (!TOKEN_PATTERN.test(zeldaSession.playerToken)) {
      throw new Error("Ο λογαριασμός Zelda επέστρεψε μη έγκυρη συνεδρία.");
    }

    await this.request(
      "app-accounts",
      {
        action: "linkProvider",
        provider: "zelda",
        providerToken: zeldaSession.playerToken,
        profileToken
      }
    );
    return this.loadSession(profileToken);
  }

  async openZeldaProviderSession(): Promise<{ providerToken: string; expiresAt: string }> {
    const token = this.getStoredToken();
    if (!token) throw new Error("Πρέπει πρώτα να συνδεθείς.");
    return this.request(
      "app-accounts",
      { action: "openProviderSession", provider: "zelda", profileToken: token }
    );
  }

  async logout(): Promise<void> {
    const token = this.getStoredToken();
    try {
      if (token) {
        await this.request("app-accounts", { action: "logout", profileToken: token });
      }
    } finally {
      this.storage?.removeItem(SESSION_KEY);
    }
  }
}
