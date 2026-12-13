export type DataMode = "memory" | "supabase";

const PLACEHOLDER = /placeholder|your-project|example\.supabase|changeme|xxxxx/i;

export function isConfiguredSecret(value: string | undefined | null): value is string {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return false;
  return !PLACEHOLDER.test(trimmed);
}

export function isPublicSupabaseConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anon = env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  if (!url || !anon) return false;
  if (PLACEHOLDER.test(url) || PLACEHOLDER.test(anon)) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function isSupabaseConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anon = env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  const service = env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
  if (!url || !anon || !service) return false;
  if (PLACEHOLDER.test(url) || PLACEHOLDER.test(anon) || PLACEHOLDER.test(service)) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
  } catch {
    return false;
  }
  return true;
}

export function dataMode(env: NodeJS.ProcessEnv = process.env): DataMode {
  const forced = env.ENTERPRISE_MIND_DATA_MODE?.trim();
  if (forced === "memory") {
    if (env.VERCEL_ENV === "production") {
      throw new Error("Memory mode is refused when VERCEL_ENV=production.");
    }
    return "memory";
  }
  if (forced === "supabase") {
    if (!isSupabaseConfigured(env)) {
      throw new Error("ENTERPRISE_MIND_DATA_MODE=supabase requires the Supabase environment variables.");
    }
    return "supabase";
  }
  if (isSupabaseConfigured(env)) return "supabase";
  if (env.VERCEL_ENV === "production") {
    throw new Error("Supabase environment variables are required when VERCEL_ENV=production.");
  }
  return "memory";
}

export const LOCAL_COOKIE = "em_local_user";
export const PAYLOAD_LIMIT = 500_000;

// Flux tables live in their own Postgres schema so the app can share a
// Supabase project with other apps. PostgREST must expose this schema.
export const FLUX_DB_SCHEMA = "flux";
