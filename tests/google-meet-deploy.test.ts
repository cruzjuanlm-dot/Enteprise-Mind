import assert from "node:assert/strict";
import test from "node:test";
import { CREATE_BOT_BACKOFF_MS } from "../src/lib/recall/config";
import { handleDeployGoogleMeet, handleMeetBotStatus } from "../src/lib/recall/deploy-meet";
import type { RecallDeps } from "../src/lib/recall/deps";
import { FLUX_BOT_NAME, canonicalGoogleMeetUrl, googleMeetBotPayload } from "../src/lib/recall/google-meet";
import { MemoryRecallStore } from "../src/lib/recall/store";

const NOW = Date.parse("2026-12-11T12:00:00Z");
const MEET = "https://meet.google.com/abc-defg-hij";

test("Google Meet payload names Flux Bot and keeps recallai_streaming", () => {
  const payload = googleMeetBotPayload(MEET, "2026-12-11T12:20:00.000Z");
  assert.equal(payload.bot_name, "Flux Bot");
  assert.equal(payload.bot_name, FLUX_BOT_NAME);
  assert.equal(payload.meeting_url, MEET);
  assert.equal(payload.join_at, "2026-12-11T12:20:00.000Z");
  assert.deepEqual(payload.recording_config.transcript.provider.recallai_streaming, {});
  assert.equal(payload.automatic_leave?.waiting_room_timeout, 600);
  assert.equal(canonicalGoogleMeetUrl("https://meet.google.com/abc-defg-hij?authuser=0"), MEET);
  assert.equal(canonicalGoogleMeetUrl("https://meet.google.com/lookup/Abcd_123"), "https://meet.google.com/lookup/Abcd_123");
  for (const bad of [
    "",
    "http://meet.google.com/abc-defg-hij",
    "https://zoom.us/j/123",
    "https://meet.google.com/",
    "https://meet.google.com.evil.com/abc-defg-hij",
    "https://user:pass@meet.google.com/abc-defg-hij",
    "https://meet.google.com/not-a-code",
  ]) {
    assert.equal(canonicalGoogleMeetUrl(bad), null, bad);
  }
});

test("deploy sends Flux Bot, rejects bad Meet URLs, and reports missing or unbilled Recall", async () => {
  const store = new MemoryRecallStore();
  const calls: { url: string; authorization: string; body: { bot_name?: string; meeting_url?: string; join_at?: string; recording_config?: { transcript?: { provider?: { recallai_streaming?: object } } } } }[] = [];
  let mode: "ok" | "unbilled" | "billing" | "empty" | "capacity" = "ok";
  let sent = 0;
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({
      url: String(input),
      authorization: new Headers(init?.headers).get("authorization") ?? "",
      body: JSON.parse(String(init?.body)) as (typeof calls)[number]["body"],
    });
    if (mode === "unbilled") return new Response(JSON.stringify({ code: "payment_required" }), { status: 402 });
    if (mode === "billing") return new Response("this workspace is not billed", { status: 403 });
    if (mode === "empty") return new Response("no id", { status: 200, headers: { "content-type": "text/plain" } });
    if (mode === "capacity") return new Response("full", { status: 507 });
    sent += 1;
    return Response.json({ id: `recall-bot-meet-${sent}` });
  };
  const base = env();

  const created = await handleDeployGoogleMeet(request({ meetingUrl: MEET, projectId: "project.kilnwatch", workspaceId: "workspace.hearthline" }), deps(store, fetchImpl, base), "allowed");
  assert.equal(created.status, 200);
  const createdBody = (await created.json()) as { recallBotId: string; status: string; botId: string; workspaceId: string; message: string };
  assert.equal(createdBody.recallBotId, "recall-bot-meet-1");
  assert.equal(createdBody.status, "joining");
  assert.match(createdBody.message, /not stored/);
  assert.equal(createdBody.workspaceId, "workspace.hearthline");
  assert.equal(calls[0]?.url, "https://us-east-1.recall.ai/api/v1/bot/");
  assert.equal(calls[0]?.authorization, "Token recall-test-key");
  assert.equal(calls[0]?.body.bot_name, "Flux Bot");
  assert.equal(calls[0]?.body.meeting_url, MEET);
  assert.deepEqual(calls[0]?.body.recording_config?.transcript?.provider?.recallai_streaming, {});

  const scheduled = await handleDeployGoogleMeet(
    request({ meetingUrl: `${MEET}?authuser=1`, startsAt: new Date(NOW + 11 * 60 * 1000).toISOString() }),
    deps(store, fetchImpl, base),
    "allowed",
  );
  assert.equal(scheduled.status, 200);
  const scheduledBody = (await scheduled.json()) as { status: string; scheduled: boolean };
  assert.equal(scheduledBody.scheduled, true);
  assert.equal(scheduledBody.status, "joining");
  assert.equal(calls[1]?.body.meeting_url, MEET);
  assert.ok(calls[1]?.body.join_at);

  calls.length = 0;
  const badUrl = await handleDeployGoogleMeet(request({ meetingUrl: "https://zoom.us/j/1" }), deps(store, fetchImpl, base), "allowed");
  assert.equal(badUrl.status, 400);
  assert.equal(((await badUrl.json()) as { error: string }).error, "invalid_meet_url");
  assert.equal(calls.length, 0);

  const missingKey = await handleDeployGoogleMeet(request({ meetingUrl: MEET }), deps(store, fetchImpl, { ...base, RECALL_API_KEY: "" }), "allowed");
  assert.equal(missingKey.status, 503);
  const missingBody = (await missingKey.json()) as { error: string; message: string };
  assert.equal(missingBody.error, "missing_recall_api_key");
  assert.match(missingBody.message, /No bot was sent/);
  assert.equal(calls.length, 0);

  const inactive = await handleDeployGoogleMeet(
    request({ meetingUrl: MEET }),
    deps(store, fetchImpl, { ...base, FLUX_SUBSCRIPTION_ACTIVE: "false" }),
    "allowed",
  );
  assert.equal(inactive.status, 403);
  assert.equal(((await inactive.json()) as { error: string }).error, "subscription_inactive");
  assert.equal(calls.length, 0);

  mode = "unbilled";
  const unbilled = await handleDeployGoogleMeet(request({ meetingUrl: MEET }), deps(store, fetchImpl, base), "allowed");
  assert.equal(unbilled.status, 402);
  const unbilledBody = (await unbilled.json()) as { error: string; message: string };
  assert.equal(unbilledBody.error, "recall_unbilled");
  assert.match(unbilledBody.message, /not billed/);

  mode = "billing";
  const billing = await handleDeployGoogleMeet(request({ meetingUrl: MEET }), deps(store, fetchImpl, base), "allowed");
  assert.equal(billing.status, 402);
  assert.equal(((await billing.json()) as { error: string }).error, "recall_unbilled");

  mode = "empty";
  const empty = await handleDeployGoogleMeet(request({ meetingUrl: MEET }), deps(store, fetchImpl, base), "allowed");
  assert.equal(empty.status, 502);
  assert.equal(((await empty.json()) as { error: string }).error, "recall_rejected");

  mode = "capacity";
  const sleeps: number[] = [];
  const capacity = await handleDeployGoogleMeet(
    request({ meetingUrl: MEET }),
    deps(store, fetchImpl, base, async (ms) => {
      sleeps.push(ms);
    }),
    "allowed",
  );
  assert.equal(capacity.status, 507);
  assert.deepEqual(sleeps, [CREATE_BOT_BACKOFF_MS]);

  const anonymous = await handleDeployGoogleMeet(request({ meetingUrl: MEET }), deps(store, fetchImpl, base), "anonymous");
  assert.equal(anonymous.status, 401);
  const snapshot = await store.snapshot();
  assert.equal(snapshot.meetings.length, 2);
  assert.equal(snapshot.bots.length, 2);
  assert.equal(snapshot.artifacts.length, 0);

  await store.updateBotStatus("recall-bot-meet-1", "in_call_recording");
  const inCall = await handleMeetBotStatus(new Request(`https://enterprise-mind.local/api/meet/deploy?botId=${createdBody.botId}`), deps(store, fetchImpl, base), "allowed");
  assert.equal(inCall.status, 200);
  assert.equal(((await inCall.json()) as { status: string }).status, "in_call");

  await store.updateBotStatus("recall-bot-meet-1", "recording_done");
  const processing = await handleMeetBotStatus(new Request(`https://enterprise-mind.local/api/meet/deploy?botId=${createdBody.botId}`), deps(store, fetchImpl, base), "allowed");
  assert.equal(((await processing.json()) as { status: string }).status, "processing");

  await store.updateBotStatus("recall-bot-meet-1", "transcript_processed");
  const done = await handleMeetBotStatus(new Request(`https://enterprise-mind.local/api/meet/deploy?botId=${createdBody.botId}`), deps(store, fetchImpl, base), "allowed");
  const doneBody = (await done.json()) as { status: string; message: string };
  assert.equal(doneBody.status, "done");
  assert.match(doneBody.message, /Source ID/);

  await store.updateBotStatus("recall-bot-meet-1", "fatal");
  const failed = await handleMeetBotStatus(new Request(`https://enterprise-mind.local/api/meet/deploy?botId=${createdBody.botId}`), deps(store, fetchImpl, base), "allowed");
  assert.equal(((await failed.json()) as { status: string }).status, "error");
});

function env(): NodeJS.ProcessEnv {
  return {
    NODE_ENV: "test",
    FLUX_BOTS_AUTH_SECRET: "bots-test-secret",
    FLUX_SUBSCRIPTION_ACTIVE: "true",
    RECALL_API_KEY: "recall-test-key",
    RECALL_REGION: "us-east-1",
  };
}

function request(body: Record<string, string>): Request {
  return new Request("https://enterprise-mind.local/api/meet/deploy", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function deps(
  store: MemoryRecallStore,
  fetchImpl: typeof fetch,
  env: NodeJS.ProcessEnv,
  sleep: (ms: number) => Promise<void> = async () => undefined,
): RecallDeps {
  return {
    env,
    fetch: fetchImpl,
    sleep,
    now: () => NOW,
    store,
    root: process.cwd(),
    schedule() {
      throw new Error("deploy does not schedule work");
    },
  };
}
