import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

function envValue(name: string): string {
  return (process.env[name] ?? "").trim();
}

/**
 * The app must still run as a local game before Supabase is configured.
 * Placeholder values from .env.example are treated as "not configured".
 */
export function isSupabaseConfigured(): boolean {
  const url = envValue("NEXT_PUBLIC_SUPABASE_URL");
  const key = envValue("NEXT_PUBLIC_SUPABASE_ANON_KEY");

  return (
    url.startsWith("https://") &&
    !url.includes("your-project-ref") &&
    key.length > 20 &&
    !key.includes("your-anon-key")
  );
}

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (client) return client;

  client = createClient(
    envValue("NEXT_PUBLIC_SUPABASE_URL"),
    envValue("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    },
  );

  return client;
}

/**
 * Cloud mode uses Supabase anonymous auth. If the project has anonymous
 * sign-ins disabled (or the network is down), callers fall back to local mode.
 */
export async function ensureCloudSession(): Promise<SupabaseClient | null> {
  const supabase = getSupabase();
  if (!supabase) return null;

  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session) return supabase;

    const { error } = await supabase.auth.signInAnonymously();
    if (error) {
      console.warn(
        "Supabase anonymous sign-in failed. Enable Anonymous Sign-ins in the Supabase dashboard to use cloud mode.",
        error.message,
      );
      return null;
    }

    return supabase;
  } catch (cause) {
    console.warn("Supabase is unreachable; using the local game.", cause);
    return null;
  }
}
