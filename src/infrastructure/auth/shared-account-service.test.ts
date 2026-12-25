import { describe, expect, it, vi } from "vitest";
import { SharedAccountService } from "./shared-account-service";

class MemoryStorage {
  private readonly values = new Map<string, string>();
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}

const token = "a".repeat(64);
const profile = { id: "profile-1", username: "tester" };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

describe("SharedAccountService", () => {

  it("calls the browser fetch function with its required global receiver by default", async () => {
    const storage = new MemoryStorage();
    let callCount = 0;
    const fetchMock = vi.fn(async function (this: unknown): Promise<Response> {
      expect(this).toBe(globalThis);
      callCount += 1;
      return jsonResponse(
        callCount === 1
          ? { ok: true, profileToken: token, profile }
          : callCount === 2
            ? { ok: true, profile }
            : { ok: true, profile, membership: { status: "active" }, linkedApps: [] }
      );
    });
    vi.stubGlobal("fetch", fetchMock);
    try {
      const service = new SharedAccountService({
        projectUrl: "https://example.supabase.co",
        publishableKey: "sb_publishable_test",
        storage
      });

      const session = await service.login("tester", "correct-horse-battery");

      expect(session.profile.id).toBe("profile-1");
      expect(fetchMock).toHaveBeenCalledTimes(3);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("registers through the shared account service and stores only the opaque profile token", async () => {
    const storage = new MemoryStorage();
    const fetcher = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ ok: true, profileToken: token, profile }))
      .mockResolvedValueOnce(jsonResponse({ ok: true, membership: { status: "active" } }))
      .mockResolvedValueOnce(jsonResponse({ ok: true, profile }))
      .mockResolvedValueOnce(jsonResponse({ ok: true, profile, membership: { status: "active" }, linkedApps: [] }));
    const service = new SharedAccountService({
      projectUrl: "https://example.supabase.co",
      publishableKey: "sb_publishable_test",
      fetcher,
      storage
    });

    const session = await service.register({ username: "tester", password: "correct-horse-battery" });

    expect(session.profile.id).toBe("profile-1");
    expect(session.membership?.status).toBe("active");
    expect(service.getStoredToken()).toBe(token);
    expect(fetcher.mock.calls[0][0]).toContain("/functions/v1/app-accounts");
    expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toMatchObject({ action: "registerProfile" });
    expect(fetcher.mock.calls[1][0]).toContain("/functions/v1/timepassby-account");
    expect(fetcher.mock.calls[3][1]?.headers).toMatchObject({ Authorization: "Bearer " + token });
  });

  it("restores the common profile and Time By Pass membership independently", async () => {
    const storage = new MemoryStorage();
    storage.setItem("timepassby.shared-profile-token", token);
    const fetcher = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ ok: true, profile }))
      .mockResolvedValueOnce(jsonResponse({
        ok: true,
        profile,
        membership: { status: "active", createdAt: "2026-12-25T10:00:00.000Z" },
        linkedApps: ["zelda"]
      }));
    const service = new SharedAccountService({
      projectUrl: "https://example.supabase.co",
      publishableKey: "sb_publishable_test",
      fetcher,
      storage
    });

    const session = await service.restoreSession();

    expect(session?.membership?.status).toBe("active");
    expect(session?.linkedApps).toEqual(["zelda"]);
  });

  it("does not discard the stored token on a temporary server failure", async () => {
    const storage = new MemoryStorage();
    storage.setItem("timepassby.shared-profile-token", token);
    const fetcher = vi.fn().mockResolvedValue(jsonResponse({ error: "service unavailable" }, 503));
    const service = new SharedAccountService({
      projectUrl: "https://example.supabase.co",
      publishableKey: "sb_publishable_test",
      fetcher,
      storage
    });

    await expect(service.restoreSession()).rejects.toThrow("service unavailable");
    expect(service.getStoredToken()).toBe(token);
  });

  it("clears the stored token after a confirmed logout request", async () => {
    const storage = new MemoryStorage();
    storage.setItem("timepassby.shared-profile-token", token);
    const service = new SharedAccountService({
      projectUrl: "https://example.supabase.co",
      publishableKey: "sb_publishable_test",
      fetcher: vi.fn().mockResolvedValue(jsonResponse({ ok: true })),
      storage
    });

    await service.logout();

    expect(service.getStoredToken()).toBeNull();
  });
});
