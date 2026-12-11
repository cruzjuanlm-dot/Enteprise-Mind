import { randomUUID } from "node:crypto";
import type { Actor } from "../domain";
import { canIngest } from "../authz";
import { SubscriptionInactiveError, requireActiveSubscription } from "../subscription";
import { TokenAuthError } from "../tokens/crypto";
import { createRecallBot } from "./client";
import { JOIN_AT_LEAD_MS, recallApiKey, recallRegion } from "./config";
import { authorizeBotCaller } from "./create-bot";
import type { RecallDeps } from "./deps";
import { RecallError } from "./errors";
import { recallErrorResponse } from "./http";
import {
  canonicalGoogleMeetUrl,
  clientBotStatus,
  clientStatusDetail,
  deployErrorMessage,
  googleMeetBotPayload,
} from "./google-meet";

export type MeetDeployAccess = "allowed" | "anonymous" | "forbidden";

const PROJECT_ID = /^project\.[a-z0-9]+(?:-[a-z0-9]+)*$/;
const WORKSPACE_ID = /^workspace\.[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DEFAULT_PROJECT = "project.kilnwatch";

export function meetDeployAccess(actor: Actor | null): MeetDeployAccess {
  const membership = actor?.memberships[0];
  if (!actor || !membership) return "anonymous";
  return canIngest(actor, membership.tenantId) ? "allowed" : "forbidden";
}

export async function handleDeployGoogleMeet(
  request: Request,
  deps: RecallDeps,
  access: MeetDeployAccess,
): Promise<Response> {
  try {
    await authorizeDeploy(request, deps, access);
    const body = await readDeployBody(request);
    requireActiveSubscription(deps.env);
    const region = recallRegion(deps.env);
    const apiKey = recallApiKey(deps.env);
    const startsAt = body.startsAt ? new Date(body.startsAt) : null;
    if (body.startsAt && (!startsAt || Number.isNaN(startsAt.getTime()))) {
      throw new RecallError("invalid_request", 400);
    }
    const scheduled = Boolean(startsAt && startsAt.getTime() - deps.now() > JOIN_AT_LEAD_MS);
    const payload = googleMeetBotPayload(body.meetingUrl, scheduled && startsAt ? startsAt.toISOString() : null);
    const created = await createRecallBot({
      region,
      apiKey,
      payload,
      fetch: deps.fetch,
      sleep: deps.sleep,
    });
    const meeting = await deps.store.createMeeting({
      id: `meeting.${randomUUID()}`,
      title: body.title,
      projectId: body.projectId,
      workspaceId: body.workspaceId,
      calendarEventId: null,
      decisionId: null,
      meetingUrl: body.meetingUrl,
      startsAt: startsAt ? startsAt.toISOString() : null,
    });
    const rawStatus = scheduled ? "scheduled" : "joining";
    const bot = await deps.store.createBot({
      id: `bot.${randomUUID()}`,
      meetingId: meeting.id,
      recallBotId: created.id,
      status: rawStatus,
      joinAt: payload.join_at ?? null,
    });
    const status = clientBotStatus(rawStatus);
    return Response.json({
      meetingId: meeting.id,
      botId: bot.id,
      recallBotId: created.id,
      projectId: meeting.projectId,
      workspaceId: meeting.workspaceId ?? null,
      joinAt: bot.joinAt,
      scheduled,
      rawStatus,
      status,
      message: clientStatusDetail(status, rawStatus),
    });
  } catch (error) {
    return deployFailure(error);
  }
}

export async function handleMeetBotStatus(
  request: Request,
  deps: RecallDeps,
  access: MeetDeployAccess,
): Promise<Response> {
  try {
    await authorizeDeploy(request, deps, access);
    const botId = new URL(request.url).searchParams.get("botId")?.trim() ?? "";
    if (!botId || botId.length > 80) throw new RecallError("invalid_request", 400);
    const bot = await deps.store.findBotById(botId);
    if (!bot) throw new RecallError("not_found", 404);
    const meeting = await deps.store.findMeeting(bot.meetingId);
    const status = clientBotStatus(bot.status);
    return Response.json({
      meetingId: bot.meetingId,
      botId: bot.id,
      recallBotId: bot.recallBotId,
      projectId: meeting?.projectId ?? null,
      workspaceId: meeting?.workspaceId ?? null,
      meetingUrl: meeting?.meetingUrl ?? null,
      joinAt: bot.joinAt,
      rawStatus: bot.status,
      status,
      message: clientStatusDetail(status, bot.status),
    });
  } catch (error) {
    return deployFailure(error);
  }
}

async function authorizeDeploy(request: Request, deps: RecallDeps, access: MeetDeployAccess): Promise<void> {
  const header = request.headers.get("authorization") ?? "";
  if (/^Bearer\s+\S/.test(header)) {
    await authorizeBotCaller(request, deps);
    return;
  }
  if (access === "allowed") return;
  if (access === "forbidden") throw new RecallError("forbidden", 403);
  throw new RecallError("unauthorized", 401);
}

async function readDeployBody(request: Request): Promise<{
  meetingUrl: string;
  title: string;
  projectId: string;
  workspaceId: string | null;
  startsAt: string | null;
}> {
  const record = await readRecord(request);
  const meetingUrl = canonicalGoogleMeetUrl(typeof record.meetingUrl === "string" ? record.meetingUrl : "");
  if (!meetingUrl) throw new RecallError("invalid_meet_url", 400);
  const title = typeof record.title === "string" && record.title.trim() ? record.title.trim().slice(0, 200) : "Google Meet";
  const projectId = typeof record.projectId === "string" && record.projectId.trim() ? record.projectId.trim() : DEFAULT_PROJECT;
  if (!PROJECT_ID.test(projectId)) throw new RecallError("invalid_request", 400);
  const workspaceRaw = typeof record.workspaceId === "string" ? record.workspaceId.trim() : "";
  if (workspaceRaw && !WORKSPACE_ID.test(workspaceRaw)) throw new RecallError("invalid_request", 400);
  const startsAt = typeof record.startsAt === "string" && record.startsAt.trim() ? record.startsAt.trim() : null;
  return { meetingUrl, title, projectId, workspaceId: workspaceRaw || null, startsAt };
}

async function readRecord(request: Request): Promise<Record<string, unknown>> {
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("application/json")) {
    try {
      const payload = (await request.json()) as unknown;
      if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new RecallError("invalid_request", 400);
      return payload as Record<string, unknown>;
    } catch (error) {
      if (error instanceof RecallError) throw error;
      throw new RecallError("invalid_request", 400);
    }
  }
  try {
    const form = await request.formData();
    return {
      meetingUrl: form.get("meetingUrl"),
      title: form.get("title"),
      projectId: form.get("projectId"),
      workspaceId: form.get("workspaceId"),
      startsAt: form.get("startsAt"),
    };
  } catch {
    throw new RecallError("invalid_request", 400);
  }
}

function deployFailure(error: unknown): Response {
  if (error instanceof SubscriptionInactiveError || error instanceof TokenAuthError || error instanceof RecallError) {
    return Response.json({ error: error.code, message: deployErrorMessage(error.code) }, { status: error.status });
  }
  return recallErrorResponse(error);
}
