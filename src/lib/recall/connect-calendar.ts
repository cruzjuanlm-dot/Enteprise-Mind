import { RECALL_TIMEOUT_MS, recallApiKey, recallRegion } from "./config";
import { RecallError } from "./errors";
import { recallApiOrigin, recallCalendarsUrl } from "./region";

const MAX_PAGES = 25;
const PUBLIC_ID = /^[A-Za-z0-9_-]{8,80}$/;

type RemoteCalendar = {
  id: string;
  platform: string;
  status: string;
};

/**
 * Connect the dedicated Google account to Recall Calendar V2.
 * Reuses one existing google_calendar so a second run does not create a duplicate.
 * Returns only the calendar id.
 */
export async function connectRecallCalendar(input: { env: NodeJS.ProcessEnv; fetch: typeof fetch }): Promise<string> {
  const region = recallRegion(input.env);
  const apiKey = recallApiKey(input.env);
  const clientId = requiredGoogle(input.env, "GOOGLE_OAUTH_CLIENT_ID", "missing_google_oauth_client_id");
  const clientSecret = requiredGoogle(input.env, "GOOGLE_OAUTH_CLIENT_SECRET", "missing_google_oauth_client_secret");
  const refreshToken = requiredGoogle(input.env, "GOOGLE_OAUTH_REFRESH_TOKEN", "missing_google_oauth_refresh_token");
  const secrets = [clientId, clientSecret, refreshToken, apiKey];
  const existing = await listGoogleCalendars(input.fetch, region, apiKey);
  if (existing.length > 1) throw new RecallError("multiple_google_calendars", 409);
  if (existing.length === 1) return publicId(existing[0]?.id ?? "", secrets);
  const created = await input.fetch(recallCalendarsUrl(region), {
    method: "POST",
    headers: {
      Authorization: `Token ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      platform: "google_calendar",
      oauth_client_id: clientId,
      oauth_client_secret: clientSecret,
      oauth_refresh_token: refreshToken,
    }),
    signal: AbortSignal.timeout(RECALL_TIMEOUT_MS),
  });
  if (!created.ok) throw new RecallError("recall_rejected", 502);
  let body: unknown;
  try {
    body = (await created.json()) as unknown;
  } catch {
    throw new RecallError("recall_rejected", 502);
  }
  const id = body && typeof body === "object" && !Array.isArray(body) ? (body as { id?: unknown }).id : "";
  return publicId(typeof id === "string" ? id : "", secrets);
}

async function listGoogleCalendars(fetchImpl: typeof fetch, region: string, apiKey: string): Promise<RemoteCalendar[]> {
  let url: string | null = recallCalendarsUrl(region);
  const found: RemoteCalendar[] = [];
  for (let page = 0; page < MAX_PAGES && url; page += 1) {
    const response = await fetchImpl(url, {
      method: "GET",
      headers: { Authorization: `Token ${apiKey}` },
      signal: AbortSignal.timeout(RECALL_TIMEOUT_MS),
    });
    if (!response.ok) throw new RecallError("recall_rejected", 502);
    let body: unknown;
    try {
      body = (await response.json()) as unknown;
    } catch {
      throw new RecallError("recall_rejected", 502);
    }
    const record = body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
    const rows = record && Array.isArray(record.results) ? record.results : Array.isArray(body) ? body : [];
    for (const row of rows) {
      const calendar = parseCalendar(row);
      if (calendar?.platform === "google_calendar") found.push(calendar);
    }
    const next = record && typeof record.next === "string" ? record.next : "";
    url = next ? safeNext(next, region) : null;
  }
  return found;
}

function parseCalendar(value: unknown): RemoteCalendar | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as { id?: unknown; platform?: unknown; status?: unknown };
  if (typeof record.id !== "string" || typeof record.platform !== "string") return null;
  return {
    id: record.id,
    platform: record.platform,
    status: typeof record.status === "string" ? record.status : "",
  };
}

function safeNext(next: string, region: string): string {
  let url: URL;
  try {
    url = new URL(next);
  } catch {
    throw new RecallError("recall_rejected", 502);
  }
  if (url.origin !== recallApiOrigin(region)) throw new RecallError("recall_rejected", 502);
  if (!url.pathname.startsWith("/api/v2/calendars")) throw new RecallError("recall_rejected", 502);
  return url.toString();
}

function requiredGoogle(env: NodeJS.ProcessEnv, name: string, code: string): string {
  const value = env[name]?.trim() ?? "";
  if (!value) throw new RecallError(code, 503);
  return value;
}

function publicId(id: string, secrets: string[]): string {
  const trimmed = id.trim();
  if (!PUBLIC_ID.test(trimmed)) throw new RecallError("recall_rejected", 502);
  if (secrets.some((secret) => secret.length > 0 && trimmed.includes(secret))) throw new RecallError("recall_rejected", 502);
  return trimmed;
}
