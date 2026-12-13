import type { CreateBotPayload } from "./client";

export const FLUX_BOT_NAME = "Flux Bot";

export const CLIENT_WORKSPACES = [{ id: "workspace.hearthline", name: "Hearthline Instruments" }] as const;

export type ClientBotStatus = "joining" | "in_call" | "processing" | "done" | "error";

const JOINING = new Set(["scheduled", "joining", "joining_call", "in_waiting_room"]);
const IN_CALL = new Set(["in_call_not_recording", "in_call_recording", "recording_permission_allowed"]);
const PROCESSING = new Set(["call_ended", "recording_done", "processing", "transcript_ready"]);

export function canonicalGoogleMeetUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2000) return null;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  if (url.port && url.port !== "443") return null;
  if (url.hostname.toLowerCase() !== "meet.google.com") return null;
  const path = url.pathname.replace(/\/+$/, "");
  if (/^\/[a-z0-9]{3,4}-[a-z0-9]{3,4}-[a-z0-9]{3,4}$/i.test(path)) {
    return `https://meet.google.com${path.toLowerCase()}`;
  }
  if (/^\/lookup\/[A-Za-z0-9_-]{4,128}$/.test(path)) {
    return `https://meet.google.com${path}`;
  }
  return null;
}

/**
 * Google Meet caps `waiting_room_timeout` at 600 seconds. Recall's generic default
 * is 1200, which Meet rejects, so Flux Bot states the Meet cap explicitly.
 */
export const FLUX_WAITING_ROOM_TIMEOUT_SECONDS = 600;

export type FluxBotConfig = {
  bot_name: string;
  automatic_leave: {
    waiting_room_timeout: number;
  };
  recording_config: CreateBotPayload["recording_config"];
};

/**
 * Shared Flux Bot body for the manual Google Meet deploy and Calendar V2.
 * Calendar scheduling omits `meeting_url` and `join_at`; Recall fills those
 * from the calendar event.
 */
export function fluxBotConfig(): FluxBotConfig {
  return {
    bot_name: FLUX_BOT_NAME,
    automatic_leave: {
      waiting_room_timeout: FLUX_WAITING_ROOM_TIMEOUT_SECONDS,
    },
    recording_config: {
      transcript: {
        provider: {
          recallai_streaming: {},
        },
      },
    },
  };
}

/**
 * Google Meet Create Bot body. Transcription stays on Recall's built-in
 * `recallai_streaming` provider so `/api/webhooks/recall` still receives `transcript.done`.
 */
export function googleMeetBotPayload(meetingUrl: string, joinAt?: string | null): CreateBotPayload {
  const payload: CreateBotPayload = {
    meeting_url: meetingUrl,
    ...fluxBotConfig(),
  };
  if (joinAt) payload.join_at = joinAt;
  return payload;
}

export function clientBotStatus(raw: string): ClientBotStatus {
  const value = raw.trim().toLowerCase();
  if (value === "cancelled" || value === "canceled") return "error";
  if (value.includes("fatal") || value.includes("fail") || value.includes("denied") || value === "error") return "error";
  if (value === "done" || value === "transcript_processed" || value === "bot.done") return "done";
  if (IN_CALL.has(value)) return "in_call";
  if (PROCESSING.has(value)) return "processing";
  if (JOINING.has(value)) return "joining";
  return "joining";
}

export function clientStatusLabel(status: ClientBotStatus): string {
  if (status === "in_call") return "In call";
  if (status === "processing") return "Processing";
  if (status === "done") return "Done";
  if (status === "error") return "Error";
  return "Joining";
}

export function clientStatusDetail(status: ClientBotStatus, raw?: string): string {
  if (raw === "scheduled") return "Flux Bot is scheduled to join the Google Meet. The transcript is not stored.";
  if (raw === "cancelled" || raw === "canceled") return "Flux Bot will not join this meeting. No transcript was stored.";
  switch (status) {
    case "joining":
      return "Flux Bot is joining the Google Meet. The transcript is not stored.";
    case "in_call":
      return "Flux Bot is in the call. Recall keeps transcription until the webhook finishes.";
    case "processing":
      return "The call ended. Flux is extracting knowledge units. The transcript is not stored.";
    case "done":
      return "Extraction finished. Knowledge units stay citable by Source ID. The transcript was discarded.";
    case "error":
      return "Flux Bot stopped with an error. No transcript was stored.";
  }
}

export function deployErrorMessage(code: string): string {
  switch (code) {
    case "missing_recall_api_key":
    case "missing_recall_region":
      return "Recall is not configured. Add RECALL_API_KEY and RECALL_REGION on the server. No bot was sent.";
    case "recall_unbilled":
      return "Recall refused the bot because this API key is not billed. No meeting was joined.";
    case "subscription_inactive":
      return "This workspace is not billed for meeting bots. No bot was sent.";
    case "invalid_meet_url":
      return "Enter a Google Meet link that starts with https://meet.google.com/ and includes a meeting code.";
    case "unauthorized":
      return "Sign in to send Flux Bot into a meeting.";
    case "forbidden":
      return "A reviewer or admin can send Flux Bot. This session cannot.";
    case "recall_rejected":
      return "Recall did not accept the bot. Nothing from the meeting was stored.";
    case "recall_capacity":
      return "Recall has no free bots right now. Nothing was stored. Try again shortly.";
    case "supabase_write_failed":
      return "The meeting record could not be saved. If you chose a workspace, apply the workspace migration locally first. Recall may already have accepted the bot.";
    case "not_found":
      return "That bot is not in this server process.";
    default:
      return "Flux Bot was not sent. No transcript was stored.";
  }
}
