import { createClient } from "npm:@supabase/supabase-js@2.121.0";

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

const tokenPattern = /^[0-9a-f]{64}$/;
const encoder = new TextEncoder();

async function digest(value: string): Promise<string> {
  const hash = new Uint8Array(
    await crypto.subtle.digest("SHA-256", encoder.encode(value))
  );
  return Array.from(hash, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function authenticate(req: Request): Promise<string | null> {
  const token = (req.headers.get("authorization") || "")
    .replace(/^Bearer\s+/i, "")
    .trim();

  if (!tokenPattern.test(token)) return null;

  const tokenHash = await digest(token);
  const { data: session, error } = await db
    .from("app_account_sessions")
    .select("profile_id")
    .eq("token_hash", tokenHash)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (error) throw error;
  if (!session?.profile_id) return null;

  const { data: profile, error: profileError } = await db
    .from("app_account_profiles")
    .select("id")
    .eq("id", session.profile_id)
    .maybeSingle();

  if (profileError) throw profileError;
  if (!profile) return null;

  await db
    .from("app_account_sessions")
    .update({ last_used_at: new Date().toISOString() })
    .eq("token_hash", tokenHash);

  return profile.id as string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return reply({ error: "Method not allowed." }, 405);

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return reply({ error: "Invalid request." }, 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return reply({ error: "Invalid request." }, 400);
  }

  const allowedKeys = new Set(["action"]);
  if (Object.keys(body).some((key) => !allowedKeys.has(key))) {
    return reply({ error: "Unexpected request fields." }, 400);
  }
  if (body.action !== "session" && body.action !== "activate") {
    return reply({ error: "Unknown Time By Pass account action." }, 400);
  }

  try {
    const profileId = await authenticate(req);
    if (!profileId) return reply({ error: "The shared account session is invalid or expired." }, 401);

    if (body.action === "activate") {
      const { error: insertError } = await db
        .from("timepassby_memberships")
        .upsert(
          { profile_id: profileId, status: "active" },
          { onConflict: "profile_id", ignoreDuplicates: true }
        );
      if (insertError) throw insertError;
    }

    const [membershipResult, profileResult, linksResult] = await Promise.all([
      db.from("timepassby_memberships")
        .select("status,created_at,updated_at")
        .eq("profile_id", profileId)
        .maybeSingle(),
      db.from("app_account_profiles")
        .select("id,username,display_name_mode,first_name,last_name,custom_display_name")
        .eq("id", profileId)
        .maybeSingle(),
      db.from("app_account_links")
        .select("provider")
        .eq("profile_id", profileId),
    ]);

    if (membershipResult.error) throw membershipResult.error;
    if (profileResult.error) throw profileResult.error;
    if (linksResult.error) throw linksResult.error;
    if (!profileResult.data) return reply({ error: "The shared account profile was not found." }, 404);

    const membership = membershipResult.data;
    if (membership?.status === "suspended") {
      return reply({ error: "Time By Pass access is currently suspended." }, 403);
    }

    const profile = profileResult.data;
    const displayName = profile.display_name_mode === "custom"
      ? profile.custom_display_name
      : profile.display_name_mode === "full_name"
        ? [profile.first_name, profile.last_name].filter(Boolean).join(" ")
        : profile.display_name_mode === "first_name"
          ? profile.first_name
          : profile.username;

    return reply({
      ok: true,
      profile: {
        id: profile.id,
        username: profile.username,
        displayName: displayName || profile.username,
      },
      membership: membership
        ? { status: membership.status, createdAt: membership.created_at, updatedAt: membership.updated_at }
        : null,
      linkedApps: (linksResult.data || []).map((link) => link.provider),
    });
  } catch (error) {
    console.error("timepassby-account:", error instanceof Error ? error.message : "unknown");
    return reply({ error: "Time By Pass account service is temporarily unavailable." }, 500);
  }
});
