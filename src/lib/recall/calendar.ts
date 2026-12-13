import { randomUUID } from "node:crypto";
import { requireActiveSubscription, SubscriptionInactiveError } from "../subscription";
import { CREATE_BOT_ATTEMPTS, CREATE_BOT_BACKOFF_MS, RECALL_TIMEOUT_MS, recallApiKey, recallRegion } from "./config";
import type { RecallDeps } from "./deps";
import { RecallError } from "./errors";
import { fluxBotConfig } from "./google-meet";
import { recallApiOrigin, recallCalendarEventBotUrl, recallCalendarEventsUrl, recallCalendarUrl } from "./region";

type CalendarWebhook = {
  event: string;
  calendarId?: string;
  lastUpdatedTs?: string;
};

const DEFAULT_PROJECT = "project.kilnwatch";
const MAX_PAGES = 25;
const ID_PATTERN = /^[A-Za-z0-9_-]{1,80}$/;
const TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T[0-9:.+-]{1,32}Z?$/;

type CalendarBot = {
  botId: string;
  deduplicationKey: string;
  startTime: string;
  meetingUrl: string;
};

type CalendarEventRecord = {
  id: string;
  startTime: string;
  meetingUrl: string | null;
  meetingPlatform: string | null;
  isDeleted: boolean;
  raw: Record<string, unknown>;
  bots: CalendarBot[];
};

export function configuredCalendarId(env: NodeJS.ProcessEnv): string | null {
  const value = env.RECALL_CALENDAR_ID?.trim() ?? "";
  return value.length > 0 ? value : null;
}

export function acceptsCalendar(env: NodeJS.ProcessEnv, calendarId: string): boolean {
  const configured = configuredCalendarId(env);
  return configured === null || configured === calendarId;
}

/**
 * Unset or blank allows every organizer so a fresh install can be tested.
 * A comma-separated list locks scheduling to those emails or domains.
 */
export function parseAllowedOrganizers(env: NodeJS.ProcessEnv): string[] | null {
  const raw = env.FLUX_CALENDAR_ALLOWED_ORGANIZERS?.trim() ?? "";
  if (!raw) return null;
  const entries = raw
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0);
  return entries.length > 0 ? entries : null;
}

export function organizerAllowed(email: string | null, allowlist: string[] | null): boolean {
  if (!allowlist) return true;
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const domain = normalized.split("@")[1] ?? "";
  if (!domain) return false;
  return allowlist.some((entry) => {
    if (entry.startsWith("@")) return domain === entry.slice(1);
    if (entry.includes("@")) return normalized === entry;
    return domain === entry;
  });
}

export function botAttendeeDeclined(raw: unknown): boolean {
  if (!raw || typeof raw !== "object") return false;
  const attendees = (raw as { attendees?: unknown }).attendees;
  if (!Array.isArray(attendees)) return false;
  for (const attendee of attendees) {
    if (!attendee || typeof attendee !== "object") continue;
    const record = attendee as { self?: unknown; responseStatus?: unknown };
    if (record.self !== true) continue;
    return typeof record.responseStatus === "string" && record.responseStatus.trim().toLowerCase() === "declined";
  }
  return false;
}

export function deduplicationKey(startTime: string, meetingUrl: string): string {
  return `${startTime}-${meetingUrl}`;
}

export async function processCalendarEvent(event: CalendarWebhook, deps: RecallDeps): Promise<void> {
  const calendarId = event.calendarId?.trim() ?? "";
  if (!calendarId || !acceptsCalendar(deps.env, calendarId)) return;
  if (event.event === "calendar.update") {
    await logCalendarStatus(calendarId, deps);
    return;
  }
  if (event.event === "calendar.sync_events") {
    await syncCalendarEvents(calendarId, event.lastUpdatedTs?.trim() ?? "", deps);
  }
}

async function logCalendarStatus(calendarId: string, deps: RecallDeps): Promise<void> {
  const region = recallRegion(deps.env);
  const body = await recallJson(deps, recallCalendarUrl(region, requireId(calendarId)), "GET");
  const status = readStatus(body);
  console.log(
    JSON.stringify({
      event: status === "disconnected" ? "recall_calendar_disconnected" : "recall_calendar_status",
      calendar_id: calendarId,
      status,
    }),
  );
}

async function syncCalendarEvents(calendarId: string, lastUpdatedTs: string, deps: RecallDeps): Promise<void> {
  if (!TIMESTAMP_PATTERN.test(lastUpdatedTs)) {
    console.log(
      JSON.stringify({ event: "recall_calendar_sync_skipped", reason: "missing_last_updated_ts", calendar_id: calendarId }),
    );
    return;
  }
  const region = recallRegion(deps.env);
  const events = await listUpdatedEvents(deps, region, requireId(calendarId), lastUpdatedTs);
  const allowlist = parseAllowedOrganizers(deps.env);
  let subscriptionOpen = true;
  for (const item of events) {
    if (item.isDeleted) {
      await cancelScheduledBots(deps, item);
      continue;
    }
    if (!shouldSchedule(item, allowlist)) {
      if (item.bots.length > 0) await deleteScheduledBot(deps, region, item.id);
      await cancelScheduledBots(deps, item);
      continue;
    }
    if (!subscriptionOpen) continue;
    try {
      requireActiveSubscription(deps.env);
    } catch (error) {
      if (error instanceof SubscriptionInactiveError) {
        subscriptionOpen = false;
        console.log(
          JSON.stringify({ event: "recall_calendar_sync_skipped", reason: "subscription_inactive", calendar_id: calendarId }),
        );
        continue;
      }
      throw error;
    }
    const meetingUrl = item.meetingUrl ?? "";
    const key = deduplicationKey(item.startTime, meetingUrl);
    const scheduled = await scheduleBot(deps, region, item.id, key);
    const botId = selectBotId(scheduled, key);
    if (!botId) throw new RecallError("recall_rejected", 502);
    await upsertScheduledMeeting(deps, item.id, { ...item, bots: scheduled.bots.length > 0 ? scheduled.bots : item.bots }, botId);
  }
}

function shouldSchedule(item: CalendarEventRecord, allowlist: string[] | null): boolean {
  if (item.meetingPlatform !== "google_meet" || !item.meetingUrl) return false;
  if (botAttendeeDeclined(item.raw)) return false;
  return organizerAllowed(organizerEmail(item.raw), allowlist);
}

async function listUpdatedEvents(
  deps: RecallDeps,
  region: string,
  calendarId: string,
  lastUpdatedTs: string,
): Promise<CalendarEventRecord[]> {
  let url: string | null = recallCalendarEventsUrl(region, calendarId, lastUpdatedTs);
  const events: CalendarEventRecord[] = [];
  for (let page = 0; page < MAX_PAGES && url; page += 1) {
    const body = await recallJson(deps, url, "GET");
    const record = asRecord(body);
    const results = record && Array.isArray(record.results) ? record.results : [];
    for (const result of results) {
      const parsed = parseCalendarEvent(result);
      if (parsed) events.push(parsed);
    }
    const next = record && typeof record.next === "string" ? record.next : "";
    url = next ? safeNextUrl(next, region, "/api/v2/calendar-events") : null;
  }
  return events;
}

async function scheduleBot(deps: RecallDeps, region: string, eventId: string, key: string): Promise<CalendarEventRecord> {
  const url = recallCalendarEventBotUrl(region, requireId(eventId));
  const payload = JSON.stringify({
    deduplication_key: key,
    bot_config: fluxBotConfig(),
  });
  for (let attempt = 1; attempt <= CREATE_BOT_ATTEMPTS; attempt += 1) {
    const response = await deps.fetch(url, {
      method: "POST",
      headers: authHeaders(deps, true),
      body: payload,
      signal: AbortSignal.timeout(RECALL_TIMEOUT_MS),
    });
    if ((response.status === 507 || response.status === 409) && attempt < CREATE_BOT_ATTEMPTS) {
      await deps.sleep(CREATE_BOT_BACKOFF_MS);
      continue;
    }
    if (!response.ok) throw new RecallError(response.status === 507 ? "recall_capacity" : "recall_rejected", response.status === 507 ? 507 : 502);
    const parsed = parseCalendarEvent(await readJson(response));
    if (!parsed) throw new RecallError("recall_rejected", 502);
    return parsed;
  }
  throw new RecallError("recall_capacity", 507);
}

async function deleteScheduledBot(deps: RecallDeps, region: string, eventId: string): Promise<void> {
  const response = await deps.fetch(recallCalendarEventBotUrl(region, requireId(eventId)), {
    method: "DELETE",
    headers: authHeaders(deps, false),
    signal: AbortSignal.timeout(RECALL_TIMEOUT_MS),
  });
  if (response.ok || response.status === 404) return;
  throw new RecallError("recall_rejected", 502);
}

async function upsertScheduledMeeting(
  deps: RecallDeps,
  calendarEventId: string,
  item: CalendarEventRecord,
  botId: string,
): Promise<void> {
  const title = eventTitle(item.raw);
  const existing = await deps.store.findMeetingByCalendarEventId(calendarEventId);
  const meeting = existing
    ? await deps.store.updateMeeting(existing.id, {
        title,
        meetingUrl: item.meetingUrl,
        startsAt: item.startTime,
      })
    : await deps.store.createMeeting({
        id: `meeting.${randomUUID()}`,
        title,
        projectId: DEFAULT_PROJECT,
        calendarEventId,
        decisionId: null,
        meetingUrl: item.meetingUrl,
        startsAt: item.startTime,
      });
  if (!meeting) return;
  await deps.store.upsertBot({
    id: `bot.${randomUUID()}`,
    meetingId: meeting.id,
    recallBotId: botId,
    status: "scheduled",
    joinAt: item.startTime,
  });
  const kept = new Set(item.bots.map((bot) => bot.botId));
  kept.add(botId);
  const bots = await deps.store.findBotsByMeetingId(meeting.id);
  for (const bot of bots) {
    if (bot.status === "scheduled" && !kept.has(bot.recallBotId)) {
      await deps.store.updateBotStatus(bot.recallBotId, "cancelled");
    }
  }
}

async function cancelScheduledBots(deps: RecallDeps, item: CalendarEventRecord): Promise<void> {
  const ids = new Set(item.bots.map((bot) => bot.botId));
  const meeting = await deps.store.findMeetingByCalendarEventId(item.id);
  if (meeting) {
    const bots = await deps.store.findBotsByMeetingId(meeting.id);
    for (const bot of bots) ids.add(bot.recallBotId);
  }
  for (const id of ids) {
    const bot = await deps.store.findBotByRecallId(id);
    if (bot?.status === "scheduled") await deps.store.updateBotStatus(id, "cancelled");
  }
}

function selectBotId(item: CalendarEventRecord, key: string): string | null {
  const match = item.bots.find((bot) => bot.deduplicationKey === key);
  if (match) return match.botId;
  const sameStart = item.bots.find((bot) => bot.startTime === item.startTime);
  return sameStart?.botId ?? item.bots.at(-1)?.botId ?? null;
}

function parseCalendarEvent(value: unknown): CalendarEventRecord | null {
  const record = asRecord(value);
  if (!record || typeof record.id !== "string" || !record.id.trim()) return null;
  const startTime = typeof record.start_time === "string" ? record.start_time : "";
  const meetingUrl = typeof record.meeting_url === "string" && record.meeting_url.trim() ? record.meeting_url : null;
  const meetingPlatform = typeof record.meeting_platform === "string" ? record.meeting_platform : null;
  const raw = asRecord(record.raw) ?? {};
  const bots = Array.isArray(record.bots) ? record.bots.flatMap((bot) => parseBot(bot)) : [];
  return {
    id: record.id,
    startTime,
    meetingUrl,
    meetingPlatform,
    isDeleted: record.is_deleted === true,
    raw,
    bots,
  };
}

function parseBot(value: unknown): CalendarBot[] {
  const record = asRecord(value);
  if (!record || typeof record.bot_id !== "string" || !record.bot_id.trim()) return [];
  return [
    {
      botId: record.bot_id,
      deduplicationKey: typeof record.deduplication_key === "string" ? record.deduplication_key : "",
      startTime: typeof record.start_time === "string" ? record.start_time : "",
      meetingUrl: typeof record.meeting_url === "string" ? record.meeting_url : "",
    },
  ];
}

function organizerEmail(raw: Record<string, unknown>): string | null {
  const organizer = asRecord(raw.organizer);
  const email = organizer && typeof organizer.email === "string" ? organizer.email.trim().toLowerCase() : "";
  return email.includes("@") ? email : null;
}

function eventTitle(raw: Record<string, unknown>): string {
  const summary = typeof raw.summary === "string" ? raw.summary.trim() : "";
  return summary ? summary.slice(0, 200) : "Google Meet";
}

function readStatus(body: unknown): string {
  const record = asRecord(body);
  const status = record && typeof record.status === "string" ? record.status.trim().toLowerCase() : "";
  return status || "unknown";
}

async function recallJson(deps: RecallDeps, url: string, method: "GET"): Promise<unknown> {
  const response = await deps.fetch(url, {
    method,
    headers: authHeaders(deps, false),
    signal: AbortSignal.timeout(RECALL_TIMEOUT_MS),
  });
  if (!response.ok) throw new RecallError("recall_rejected", 502);
  return readJson(response);
}

function authHeaders(deps: RecallDeps, json: boolean): Record<string, string> {
  return {
    Authorization: `Token ${recallApiKey(deps.env)}`,
    ...(json ? { "Content-Type": "application/json" } : {}),
  };
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    throw new RecallError("recall_rejected", 502);
  }
}

function safeNextUrl(next: string, region: string, pathPrefix: string): string {
  let url: URL;
  try {
    url = new URL(next);
  } catch {
    throw new RecallError("recall_rejected", 502);
  }
  if (url.origin !== recallApiOrigin(region)) throw new RecallError("recall_rejected", 502);
  if (url.username || url.password) throw new RecallError("recall_rejected", 502);
  if (!url.pathname.startsWith(pathPrefix)) throw new RecallError("recall_rejected", 502);
  return url.toString();
}

function requireId(value: string): string {
  if (!ID_PATTERN.test(value)) throw new RecallError("recall_rejected", 502);
  return value;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}
