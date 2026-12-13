import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { connectRecallCalendar } from "../src/lib/recall/connect-calendar";
import type { RecallDeps } from "../src/lib/recall/deps";
import { RecallError } from "../src/lib/recall/errors";
import { fluxBotConfig } from "../src/lib/recall/google-meet";
import { processRecallEvent } from "../src/lib/recall/jobs";
import { signRecallBody } from "../src/lib/recall/signature";
import { MemoryRecallStore } from "../src/lib/recall/store";
import { handleRecallWebhook } from "../src/lib/recall/webhook";

const root = path.resolve(import.meta.dirname, "..");
const NOW = Date.parse("2026-12-11T12:00:00Z");
const secret = `whsec_${randomBytes(24).toString("base64")}`;
const CALENDAR = "11111111-1111-4111-8111-111111111111";
const OTHER = "33333333-3333-4333-8333-333333333333";
const EVENT = "22222222-2222-4222-8222-222222222222";
const START = "2026-12-11T15:00:00Z";
const LATER = "2026-12-11T16:00:00Z";
const SINCE = "2026-12-11T14:00:00Z";
const MEET = "https://meet.google.com/abc-defg-hij";
const BOT = "recall-bot-cal-1";
const VERBATIM = "The glaze notebook stays disconnected and this exact sentence must stay out of storage.";
const transcriptBytes = fs.readFileSync(path.join(root, "tests/fixtures/kilnwatch-standup-transcript.json"));

type Call = { url: string; method: string; authorization: string; body: Record<string, unknown> | null };

test("first sync paginates, schedules Flux Bot, and returns 200 before any fetch", async () => {
  const store = new MemoryRecallStore();
  const calls: Call[] = [];
  const queued: Array<() => Promise<void>> = [];
  const response = await handleRecallWebhook(
    signed(syncBody()),
    deps(store, fetchEvents(calls, [page([], cursorUrl()), page([meetEvent()])], scheduleResponse), (work) => queued.push(work)),
  );
  assert.equal(response.status, 200);
  assert.equal(calls.length, 0);
  assert.equal(queued.length, 1);
  await queued[0]?.();

  assert.equal(calls.length, 3);
  assert.match(calls[0]?.url ?? "", /\/api\/v2\/calendar-events\/\?/);
  assert.match(calls[0]?.url ?? "", /calendar_id=11111111-1111-4111-8111-111111111111/);
  assert.match(calls[0]?.url ?? "", /updated_at__gte=/);
  assert.equal(calls[0]?.authorization, "Token recall-test-key");
  assert.equal(calls[1]?.url, cursorUrl());
  assert.equal(calls[2]?.method, "POST");
  assert.equal(calls[2]?.url, `https://us-east-1.recall.ai/api/v2/calendar-events/${EVENT}/bot/`);
  const body = calls[2]?.body ?? {};
  assert.equal(body.deduplication_key, `${START}-${MEET}`);
  assert.equal("meeting_url" in body, false);
  assert.equal("join_at" in body, false);
  const config = body.bot_config as Record<string, unknown>;
  assert.deepEqual(config, fluxBotConfig());
  assert.equal("meeting_url" in config, false);
  assert.equal("join_at" in config, false);

  const snapshot = await store.snapshot();
  assert.equal(snapshot.meetings.length, 1);
  assert.equal(snapshot.meetings[0]?.calendarEventId, EVENT);
  assert.equal(snapshot.meetings[0]?.title, "Kilnwatch release standup");
  assert.equal(snapshot.meetings[0]?.meetingUrl, MEET);
  assert.equal(snapshot.meetings[0]?.startsAt, START);
  assert.equal(snapshot.bots.length, 1);
  assert.equal(snapshot.bots[0]?.recallBotId, BOT);
  assert.equal(snapshot.bots[0]?.status, "scheduled");
  assert.equal(snapshot.bots[0]?.meetingId, snapshot.meetings[0]?.id);

  await processRecallEvent(
    { webhookId: "msg_status", event: "bot.in_call_recording", botId: BOT, transcriptId: "", recordingId: "", statusCode: "in_call_recording" },
    deps(store, async () => { throw new Error("status_must_not_fetch"); }, () => undefined),
  );
  assert.equal((await store.snapshot()).bots[0]?.status, "in_call_recording");
});

test("a reschedule keeps one meeting, updates the start, and cancels the replaced bot", async () => {
  const store = new MemoryRecallStore();
  await run(store, [meetEvent()], scheduleResponse);
  const moved = meetEvent({ start_time: LATER });
  const calls = await run(store, [moved], (event) => scheduleResponse(event, "recall-bot-cal-2"));
  assert.equal(calls.filter((call) => call.method === "POST").length, 1);
  assert.equal(calls.find((call) => call.method === "POST")?.body?.deduplication_key, `${LATER}-${MEET}`);
  const snapshot = await store.snapshot();
  assert.equal(snapshot.meetings.length, 1);
  assert.equal(snapshot.meetings[0]?.startsAt, LATER);
  assert.equal(snapshot.meetings[0]?.calendarEventId, EVENT);
  const scheduled = snapshot.bots.filter((bot) => bot.status === "scheduled");
  const cancelled = snapshot.bots.filter((bot) => bot.status === "cancelled");
  assert.equal(scheduled.length, 1);
  assert.equal(scheduled[0]?.recallBotId, "recall-bot-cal-2");
  assert.equal(cancelled.length, 1);
  assert.equal(cancelled[0]?.recallBotId, BOT);
});

test("a deleted event cancels a scheduled bot and does not schedule another", async () => {
  const store = new MemoryRecallStore();
  await run(store, [meetEvent()], scheduleResponse);
  const calls = await run(store, [meetEvent({ is_deleted: true, bots: [{ bot_id: BOT, deduplication_key: `${START}-${MEET}`, start_time: START, meeting_url: MEET }] })], scheduleResponse);
  assert.equal(calls.some((call) => call.method === "POST"), false);
  const snapshot = await store.snapshot();
  assert.equal(snapshot.meetings.length, 1);
  assert.equal(snapshot.bots.length, 1);
  assert.equal(snapshot.bots[0]?.status, "cancelled");
});

test("a declined invite is not scheduled", async () => {
  const store = new MemoryRecallStore();
  const calls = await run(store, [meetEvent({ raw: raw({ responseStatus: "declined" }) })], scheduleResponse);
  assert.equal(calls.some((call) => call.method === "POST" || call.method === "DELETE"), false);
  assert.equal((await store.snapshot()).meetings.length, 0);
  assert.equal((await store.snapshot()).bots.length, 0);
});

test("a declined update removes a bot that was already scheduled", async () => {
  const store = new MemoryRecallStore();
  await run(store, [meetEvent()], scheduleResponse);
  const calls = await run(
    store,
    [meetEvent({ raw: raw({ responseStatus: "declined" }), bots: [{ bot_id: BOT, deduplication_key: `${START}-${MEET}`, start_time: START, meeting_url: MEET }] })],
    scheduleResponse,
  );
  assert.equal(calls.some((call) => call.method === "POST"), false);
  assert.equal(calls.some((call) => call.method === "DELETE"), true);
  assert.equal((await store.snapshot()).bots[0]?.status, "cancelled");
});

test("a non-Meet event is not scheduled", async () => {
  const store = new MemoryRecallStore();
  const calls = await run(
    store,
    [meetEvent({ meeting_platform: "zoom", meeting_url: "https://zoom.us/j/123" })],
    scheduleResponse,
  );
  assert.equal(calls.some((call) => call.method === "POST"), false);
  assert.equal((await store.snapshot()).meetings.length, 0);
});

test("an organizer allowlist schedules matching emails and domains only", async () => {
  const store = new MemoryRecallStore();
  const events = [
    meetEvent({ id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", raw: raw({ organizer: "ada@hearthline.test" }) }),
    meetEvent({ id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", raw: raw({ organizer: "mina@exact.test" }) }),
    meetEvent({ id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", raw: raw({ organizer: "bob@other.test" }) }),
  ];
  let n = 0;
  const calls = await run(store, events, (event) => scheduleResponse(event, `recall-bot-allow-${++n}`), {
    FLUX_CALENDAR_ALLOWED_ORGANIZERS: "hearthline.test,mina@exact.test",
  });
  const posted = calls.filter((call) => call.method === "POST").map((call) => call.url);
  assert.deepEqual(posted, [
    "https://us-east-1.recall.ai/api/v2/calendar-events/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/bot/",
    "https://us-east-1.recall.ai/api/v2/calendar-events/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/bot/",
  ]);
  const snapshot = await store.snapshot();
  assert.equal(snapshot.meetings.length, 2);
  assert.equal(snapshot.meetings.some((meeting) => meeting.calendarEventId === "cccccccc-cccc-4ccc-8ccc-cccccccccccc"), false);
});

test("a duplicate sync webhook does not create a second meeting or bot", async () => {
  const store = new MemoryRecallStore();
  await run(store, [meetEvent()], scheduleResponse);
  const calls = await run(store, [meetEvent()], scheduleResponse);
  assert.equal(calls.filter((call) => call.method === "POST").length, 1);
  const snapshot = await store.snapshot();
  assert.equal(snapshot.meetings.length, 1);
  assert.equal(snapshot.bots.length, 1);
  assert.equal(snapshot.bots[0]?.recallBotId, BOT);
  assert.equal(snapshot.bots[0]?.status, "scheduled");
});

test("calendar.update logs a disconnect and ignores a different calendar id", async () => {
  const store = new MemoryRecallStore();
  const lines: string[] = [];
  const original = console.log;
  console.log = (...args: unknown[]) => {
    lines.push(args.map(String).join(" "));
  };
  try {
    const calls = await runUpdate(store, CALENDAR, { id: CALENDAR, status: "disconnected", oauth_refresh_token: "refresh-secret" });
    assert.equal(calls.length, 1);
    assert.equal(calls[0]?.method, "GET");
    assert.match(calls[0]?.url ?? "", new RegExp(`/api/v2/calendars/${CALENDAR}/`));
    assert.equal(lines.length, 1);
    assert.equal(lines[0]?.includes("refresh-secret"), false);
    const logged = JSON.parse(lines[0] ?? "{}") as { event: string; calendar_id: string; status: string };
    assert.equal(logged.event, "recall_calendar_disconnected");
    assert.equal(logged.calendar_id, CALENDAR);
    assert.equal(logged.status, "disconnected");

    lines.length = 0;
    const ignored = await runUpdate(store, OTHER, { id: OTHER, status: "disconnected" }, { RECALL_CALENDAR_ID: CALENDAR });
    assert.equal(ignored.length, 0);
    assert.equal(lines.length, 0);
  } finally {
    console.log = original;
  }
});

test("transcript.done for a calendar bot reuses that meeting and publishes units", async () => {
  const store = new MemoryRecallStore();
  await run(store, [meetEvent()], scheduleResponse);
  const before = await store.snapshot();
  const catalog = copyCatalog();
  const urls: string[] = [];
  await processRecallEvent(
    {
      webhookId: "msg_done",
      event: "transcript.done",
      botId: BOT,
      transcriptId: "tr_hearth",
      recordingId: "rec_hearth",
      statusCode: "done",
    },
    deps(store, transcriptFetch(urls), () => undefined, {}, catalog),
  );
  const snapshot = await store.snapshot();
  assert.equal(snapshot.meetings.length, 1);
  assert.equal(snapshot.meetings[0]?.id, before.meetings[0]?.id);
  assert.equal(snapshot.meetings[0]?.title, "Kilnwatch release standup");
  assert.equal(snapshot.actionItems.length, 2);
  assert.equal(snapshot.decisions.length, 1);
  assert.equal(JSON.stringify(snapshot).includes(VERBATIM), false);
  assert.ok(urls.some((url) => url.includes("/api/v1/transcript/tr_hearth/")));
});

test("connect reuses one Google calendar, creates none, and refuses to print secrets", async () => {
  const calls: Call[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push(record(input, init));
    const url = String(input);
    if (url.includes("cursor=2")) {
      return Response.json({
        next: null,
        results: [{ id: CALENDAR, platform: "google_calendar", status: "connected", oauth_refresh_token: "refresh-secret" }],
      });
    }
    return Response.json({
      next: "https://us-east-1.recall.ai/api/v2/calendars/?cursor=2",
      results: [{ id: "44444444-4444-4444-8444-444444444444", platform: "microsoft_outlook", status: "connected" }],
    });
  };
  const logs: string[] = [];
  const original = console.log;
  console.log = (...args: unknown[]) => {
    logs.push(args.map(String).join(" "));
  };
  try {
    const id = await connectRecallCalendar({ env: googleEnv(), fetch: fetchImpl });
    assert.equal(id, CALENDAR);
    assert.equal(calls.some((call) => call.method === "POST"), false);
    assert.equal(logs.length, 0);
    assert.equal(JSON.stringify(calls).includes("refresh-secret"), false);
  } finally {
    console.log = original;
  }
});

test("connect creates a google_calendar when the workspace has none", async () => {
  const calls: Call[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push(record(input, init));
    if ((init?.method ?? "GET") === "GET") return Response.json({ next: null, results: [] });
    return Response.json({ id: CALENDAR, platform: "google_calendar", oauth_refresh_token: "refresh-secret" });
  };
  const id = await connectRecallCalendar({ env: googleEnv(), fetch: fetchImpl });
  assert.equal(id, CALENDAR);
  assert.equal(calls[1]?.method, "POST");
  assert.equal(calls[1]?.url, "https://us-east-1.recall.ai/api/v2/calendars/");
  assert.equal(calls[1]?.body?.platform, "google_calendar");
  assert.equal(calls[1]?.body?.oauth_client_id, "client-id");
  assert.equal(typeof calls[1]?.body?.oauth_refresh_token, "string");
});

test("connect does not create a second calendar when several Google calendars already exist", async () => {
  const fetchImpl: typeof fetch = async () =>
    Response.json({
      next: null,
      results: [
        { id: CALENDAR, platform: "google_calendar", status: "connected" },
        { id: OTHER, platform: "google_calendar", status: "connected" },
      ],
    });
  await assert.rejects(
    () => connectRecallCalendar({ env: googleEnv(), fetch: fetchImpl }),
    (error: unknown) => error instanceof RecallError && error.code === "multiple_google_calendars",
  );
});

test("connect fails closed when the refresh token is missing and the error has no secret", async () => {
  const env = googleEnv();
  delete env.GOOGLE_OAUTH_REFRESH_TOKEN;
  await assert.rejects(
    () => connectRecallCalendar({ env, fetch: async () => { throw new Error("must_not_fetch"); } }),
    (error: unknown) => {
      assert.ok(error instanceof RecallError);
      assert.equal(error.code, "missing_google_oauth_refresh_token");
      assert.equal(error.message.includes("client-secret-value"), false);
      return true;
    },
  );
});

function syncBody(calendarId = CALENDAR): string {
  return JSON.stringify({ event: "calendar.sync_events", data: { calendar_id: calendarId, last_updated_ts: SINCE } });
}

function updateBody(calendarId: string): string {
  return JSON.stringify({ event: "calendar.update", data: { calendar_id: calendarId } });
}

function raw(input: { organizer?: string; responseStatus?: string } = {}): Record<string, unknown> {
  const organizer = input.organizer ?? "ada@hearthline.test";
  return {
    summary: "Kilnwatch release standup",
    organizer: { email: organizer },
    attendees: [
      { email: organizer, organizer: true, responseStatus: "accepted" },
      { email: "flux-bot@hearthline.test", self: true, responseStatus: input.responseStatus ?? "accepted" },
    ],
  };
}

function meetEvent(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: EVENT,
    start_time: START,
    end_time: "2026-12-11T15:30:00Z",
    calendar_id: CALENDAR,
    platform: "google_calendar",
    meeting_platform: "google_meet",
    meeting_url: MEET,
    is_deleted: false,
    raw: raw(),
    bots: [],
    ...overrides,
  };
}

function page(results: Record<string, unknown>[], next: string | null = null): Record<string, unknown> {
  return { next, previous: null, results };
}

function cursorUrl(): string {
  return "https://us-east-1.recall.ai/api/v2/calendar-events/?cursor=2";
}

function scheduleResponse(event: Record<string, unknown>, botId = BOT): Record<string, unknown> {
  const start = String(event.start_time);
  const meetingUrl = String(event.meeting_url);
  return {
    ...event,
    bots: [{ bot_id: botId, deduplication_key: `${start}-${meetingUrl}`, start_time: start, meeting_url: meetingUrl }],
  };
}

async function run(
  store: MemoryRecallStore,
  events: Record<string, unknown>[],
  schedule: (event: Record<string, unknown>) => Record<string, unknown>,
  extra: Partial<NodeJS.ProcessEnv> = {},
): Promise<Call[]> {
  const calls: Call[] = [];
  const queued: Array<() => Promise<void>> = [];
  const response = await handleRecallWebhook(
    signed(syncBody()),
    deps(store, fetchEvents(calls, [page(events)], schedule), (work) => queued.push(work), extra),
  );
  assert.equal(response.status, 200);
  assert.equal(calls.length, 0);
  await queued[0]?.();
  return calls;
}

async function runUpdate(
  store: MemoryRecallStore,
  calendarId: string,
  calendar: Record<string, unknown>,
  extra: Partial<NodeJS.ProcessEnv> = {},
): Promise<Call[]> {
  const calls: Call[] = [];
  const queued: Array<() => Promise<void>> = [];
  const response = await handleRecallWebhook(
    signed(updateBody(calendarId)),
    deps(
      store,
      async (input, init) => {
        calls.push(record(input, init));
        return Response.json(calendar);
      },
      (work) => queued.push(work),
      extra,
    ),
  );
  assert.equal(response.status, 200);
  assert.equal(calls.length, 0);
  if (queued[0]) await queued[0]();
  return calls;
}

function fetchEvents(
  calls: Call[],
  pages: Record<string, unknown>[],
  schedule: (event: Record<string, unknown>) => Record<string, unknown>,
): typeof fetch {
  return async (input, init) => {
    const call = record(input, init);
    calls.push(call);
    if (call.method === "GET" && call.url.includes("/api/v2/calendar-events/")) {
      const index = call.url.includes("cursor=2") ? 1 : 0;
      return Response.json(pages[index] ?? page([]));
    }
    if (call.method === "POST" && call.url.endsWith("/bot/")) {
      const id = call.url.split("/calendar-events/")[1]?.replace(/\/bot\/$/, "") ?? "";
      const pageResults = pages.flatMap((item) => (Array.isArray(item.results) ? item.results : []));
      const event = pageResults.find((item) => item && typeof item === "object" && (item as { id?: string }).id === id);
      if (!event || typeof event !== "object") throw new Error(`missing event ${id}`);
      return Response.json(schedule(event as Record<string, unknown>));
    }
    if (call.method === "DELETE" && call.url.endsWith("/bot/")) return new Response(null, { status: 204 });
    throw new Error(`unexpected ${call.method} ${call.url}`);
  };
}

function transcriptFetch(urls: string[]): typeof fetch {
  return async (input) => {
    const url = String(input);
    urls.push(url);
    if (url.endsWith("/api/v1/transcript/tr_hearth/")) {
      return Response.json({ id: "tr_hearth", data: { download_url: "https://downloads.hearthline.test/kilnwatch.json" } });
    }
    if (url === "https://downloads.hearthline.test/kilnwatch.json") return new Response(transcriptBytes);
    throw new Error(`unexpected ${url}`);
  };
}

function record(input: Parameters<typeof fetch>[0], init: Parameters<typeof fetch>[1]): Call {
  const headers = new Headers(init?.headers);
  return {
    url: String(input),
    method: init?.method ?? "GET",
    authorization: headers.get("authorization") ?? "",
    body: init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : null,
  };
}

function signed(rawBody: string): Request {
  const timestamp = String(Math.floor(NOW / 1000));
  const signature = signRecallBody({ secret, id: "msg_calendar", timestamp, rawBody });
  return new Request("https://enterprise-mind.local/api/webhooks/recall", {
    method: "POST",
    headers: {
      "webhook-id": "msg_calendar",
      "webhook-timestamp": timestamp,
      "webhook-signature": signature,
      "content-type": "application/json",
    },
    body: rawBody,
  });
}

function deps(
  store: MemoryRecallStore,
  fetchImpl: typeof fetch,
  schedule: (work: () => Promise<void>) => void,
  extra: Partial<NodeJS.ProcessEnv> = {},
  catalog = root,
): RecallDeps {
  return {
    env: {
      NODE_ENV: "test",
      RECALL_WORKSPACE_SECRET: secret,
      RECALL_API_KEY: "recall-test-key",
      RECALL_REGION: "us-east-1",
      RECALL_DOWNLOAD_HOSTS: "downloads.hearthline.test",
      FLUX_SUBSCRIPTION_ACTIVE: "true",
      LLM_ENABLED: "false",
      ...extra,
    },
    fetch: fetchImpl,
    sleep: async () => undefined,
    now: () => NOW,
    store,
    root: catalog,
    schedule,
  };
}

function googleEnv(): NodeJS.ProcessEnv {
  return {
    NODE_ENV: "test",
    RECALL_API_KEY: "recall-test-key",
    RECALL_REGION: "us-east-1",
    GOOGLE_OAUTH_CLIENT_ID: "client-id",
    GOOGLE_OAUTH_CLIENT_SECRET: "client-secret-value",
    GOOGLE_OAUTH_REFRESH_TOKEN: "refresh-token-value",
  };
}

function copyCatalog(): string {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), "flux-calendar-"));
  for (const relative of ["ontology", "projects", "comps", "_control"]) {
    fs.cpSync(path.join(root, relative), path.join(dest, relative), { recursive: true });
  }
  fs.copyFileSync(path.join(root, "INDEX.md"), path.join(dest, "INDEX.md"));
  fs.mkdirSync(path.join(dest, "supabase/migrations"), { recursive: true });
  fs.copyFileSync(path.join(root, "supabase/seed_entities.sql"), path.join(dest, "supabase/seed_entities.sql"));
  fs.copyFileSync(
    path.join(root, "supabase/migrations/20261123120000_entities.sql"),
    path.join(dest, "supabase/migrations/20261123120000_entities.sql"),
  );
  return dest;
}
