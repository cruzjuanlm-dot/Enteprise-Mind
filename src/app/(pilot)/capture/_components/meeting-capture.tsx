"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Button, Card, CardBody, CardHeader, StatusPill } from "@/components/v2";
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

/** v2 Meeting card — same /api/meet/deploy contract as GoogleMeetDeploy. */
export function MeetingCapture({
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
    <Card>
      <CardHeader
        title="Meeting"
        meta={
          <span className="v2-muted" style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <svg className="v2-ic" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="2" y="6" width="14" height="12" rx="2" />
              <path d="m16 10 6-3v10l-6-3" />
            </svg>
            Recall.ai · us-west-2
          </span>
        }
      />
      <CardBody>
        {!recallConfigured ? (
          <p className="v2-notice" data-tone="warning" role="status">
            Recall is not configured. A send stops before any Recall request.
          </p>
        ) : null}
        {!subscriptionActive ? (
          <p className="v2-notice" data-tone="warning" role="status">
            This workspace is not billed for meeting bots. A send stops before any Recall request.
          </p>
        ) : null}
        {access === "anonymous" ? (
          <p className="v2-notice" role="status">
            <Link href="/login">Sign in</Link> to send Flux Bot into a meeting.
          </p>
        ) : null}
        {access === "forbidden" ? (
          <p className="v2-notice" data-tone="warning" role="status">
            A reviewer or admin can send Flux Bot. This session cannot.
          </p>
        ) : null}

        <form onSubmit={onSubmit} aria-busy={pending || undefined}>
          <label className="v2-flabel" htmlFor="meeting-url">
            Meeting link
          </label>
          <div className="v2-inline-form">
            <div className="v2-grow">
              <input
                id="meeting-url"
                className="v2-input"
                name="meetingUrl"
                type="url"
                inputMode="url"
                autoComplete="off"
                required
                placeholder="meet.google.com/abc-defg-hij"
                value={meetingUrl}
                onChange={(event) => setMeetingUrl(event.target.value)}
                disabled={!allowed}
              />
            </div>
            <Button type="submit" variant="primary" disabled={!allowed || pending}>
              {pending ? "Sending…" : "Send bot to meeting"}
            </Button>
          </div>

          <div className="v2-meta-grid" style={{ marginTop: 12 }}>
            <div>
              <label className="v2-flabel" htmlFor="meet-project">
                Project
              </label>
              <select
                id="meet-project"
                className="v2-select"
                name="projectId"
                value={projectId}
                onChange={(event) => setProjectId(event.target.value)}
                disabled={!allowed}
              >
                <option value="">Kilnwatch, if you skip this</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="v2-flabel" htmlFor="meet-workspace">
                Workspace
              </label>
              <select
                id="meet-workspace"
                className="v2-select"
                name="workspaceId"
                value={workspaceId}
                onChange={(event) => setWorkspaceId(event.target.value)}
                disabled={!allowed}
              >
                <option value="">No workspace</option>
                {workspaces.map((workspace) => (
                  <option key={workspace.id} value={workspace.id}>
                    {workspace.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </form>

        <div className="v2-cal-strip">
          <span>
            <b className="v2-ink">Google Calendar</b>{" "}
            <span className="v2-muted">Auto-joins events tagged</span> <code>[HRT]</code>
          </span>
          <Button size="sm" type="button" disabled title="Calendar manage needs owner approval">
            Manage
          </Button>
        </div>
        <p className="v2-muted" style={{ marginTop: 12, fontSize: 12.5 }}>
          Owner-only private storage: the transcript is kept for extraction under RLS. Flux shows only a short evidence
          quote in triage, plus the SHA-256 hash, meeting title, and date.
        </p>

        {error ? (
          <p className="v2-notice" data-tone="danger" role="alert">
            {error}
          </p>
        ) : null}
        {bot ? (
          <div aria-live="polite" style={{ marginTop: 12 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <StatusPill status={clientStatusLabel(bot.status)} />
              <span className="v2-sha">{bot.rawStatus}</span>
            </div>
            <p style={{ marginTop: 8 }}>{bot.message}</p>
            <dl className="v2-kv" style={{ marginTop: 10 }}>
              <dt>Bot</dt>
              <dd className="v2-id">{bot.recallBotId}</dd>
              <dt>Project</dt>
              <dd className="v2-id">{bot.projectId ?? "—"}</dd>
              <dt>Workspace</dt>
              <dd className="v2-id">{bot.workspaceId ?? "—"}</dd>
            </dl>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
