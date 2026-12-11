"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { StatusChip } from "@/components/status-chip";
import type { MeetDeployAccess } from "@/lib/recall/deploy-meet";
import { clientStatusLabel, type ClientBotStatus } from "@/lib/recall/google-meet";

type BotView = {
  botId: string;
  recallBotId: string;
  meetingId: string;
  projectId: string | null;
  workspaceId: string | null;
  status: ClientBotStatus;
  rawStatus: string;
  message: string;
  scheduled?: boolean;
};

export function GoogleMeetDeploy({
  access,
  recallConfigured,
  subscriptionActive,
  projects,
  workspaces,
}: {
  access: MeetDeployAccess;
  recallConfigured: boolean;
  subscriptionActive: boolean;
  projects: { id: string; name: string }[];
  workspaces: { id: string; name: string }[];
}) {
  const [meetingUrl, setMeetingUrl] = useState("");
  const [projectId, setProjectId] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bot, setBot] = useState<BotView | null>(null);
  const allowed = access === "allowed";

  useEffect(() => {
    if (!bot || bot.status === "done" || bot.status === "error") return;
    let cancelled = false;
    const timer = setInterval(() => {
      void fetch(`/api/meet/deploy?botId=${encodeURIComponent(bot.botId)}`, {
        headers: { accept: "application/json" },
      })
        .then(async (response) => {
          const payload = (await response.json()) as Partial<BotView> & { message?: string };
          if (cancelled) return;
          if (!response.ok || payload.status == null || payload.botId == null) {
            setError(payload.message ?? "Bot status could not be read. No transcript was stored.");
            return;
          }
          setBot(payload as BotView);
        })
        .catch(() => {
          if (!cancelled) setError("Bot status could not be read. No transcript was stored.");
        });
    }, 4000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [bot]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!allowed || pending) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/meet/deploy", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ meetingUrl, projectId, workspaceId }),
      });
      const payload = (await response.json()) as Partial<BotView> & { message?: string };
      if (!response.ok || payload.status == null || payload.botId == null) {
        setBot(null);
        setError(payload.message ?? "Flux Bot was not sent. No transcript was stored.");
        return;
      }
      setBot(payload as BotView);
    } catch {
      setError("Flux Bot was not sent. No transcript was stored.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="panel" aria-labelledby="meet-deploy-heading">
      <div className="panel-heading">
        <div>
          <h2 id="meet-deploy-heading">Send Flux Bot</h2>
          <p>Paste a Google Meet link. Recall is called only from the server. The transcript is not stored.</p>
        </div>
      </div>
      <div className="panel-body stack">
        {!recallConfigured ? (
          <p className="notice" data-tone="warning" role="status">
            Recall is not configured. A send stops before any Recall request.
          </p>
        ) : null}
        {!subscriptionActive ? (
          <p className="notice" data-tone="warning" role="status">
            This workspace is not billed for meeting bots. A send stops before any Recall request.
          </p>
        ) : null}
        {access === "anonymous" ? (
          <p className="notice" role="status">
            <Link href="/login">Sign in</Link> to send Flux Bot into a meeting.
          </p>
        ) : null}
        {access === "forbidden" ? (
          <p className="notice" data-tone="warning" role="status">
            A reviewer or admin can send Flux Bot. This session cannot.
          </p>
        ) : null}
        <form className="stack" onSubmit={onSubmit} aria-busy={pending || undefined}>
          <label className="field">
            <span className="label">Google Meet URL</span>
            <input
              name="meetingUrl"
              type="url"
              inputMode="url"
              autoComplete="off"
              required
              placeholder="https://meet.google.com/abc-defg-hij"
              value={meetingUrl}
              onChange={(event) => setMeetingUrl(event.target.value)}
            />
            <span className="help">Use an https://meet.google.com link with a meeting code.</span>
          </label>
          <label className="field">
            <span className="label">Project</span>
            <select name="projectId" value={projectId} onChange={(event) => setProjectId(event.target.value)}>
              <option value="">Kilnwatch, if you skip this</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
            <span className="help">Optional. Units from the meeting stay on this project and keep a Source ID.</span>
          </label>
          <label className="field">
            <span className="label">Workspace</span>
            <select name="workspaceId" value={workspaceId} onChange={(event) => setWorkspaceId(event.target.value)}>
              <option value="">No workspace</option>
              {workspaces.map((workspace) => (
                <option key={workspace.id} value={workspace.id}>
                  {workspace.name}
                </option>
              ))}
            </select>
            <span className="help">Optional. Choosing one needs the local workspace column before Supabase will store it.</span>
          </label>
          <button className="btn" type="submit" disabled={!allowed || pending}>
            {pending ? "Sending" : "Send Flux Bot"}
          </button>
        </form>
        {error ? (
          <p className="notice" data-tone="danger" role="alert">
            {error}
          </p>
        ) : null}
        {bot ? (
          <div aria-live="polite">
            <div className="cluster">
              <StatusChip status={clientStatusLabel(bot.status)} />
              <span className="meta mono">{bot.rawStatus}</span>
            </div>
            <p className="follow" role="status">
              {bot.message}
            </p>
            <p className="meta">
              Status changes when Recall posts to the webhook. This page does not ask Recall for status.
              {bot.scheduled ? " The bot is scheduled." : ""}
            </p>
            <dl className="fields follow">
              <div>
                <dt>Bot</dt>
                <dd className="mono">{bot.recallBotId}</dd>
              </div>
              <div>
                <dt>Project</dt>
                <dd className="mono">{bot.projectId ?? "—"}</dd>
              </div>
              <div>
                <dt>Workspace</dt>
                <dd className="mono">{bot.workspaceId ?? "—"}</dd>
              </div>
            </dl>
          </div>
        ) : null}
      </div>
    </section>
  );
}
