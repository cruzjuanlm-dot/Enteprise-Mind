import Link from "next/link";
import { EmptyState, List, ListGroup, ListRow, StatusIcon } from "@/components/v2";
import {
  plainStatusForCapture,
  progressForJobStatus,
  sampleCaptureJobs,
  statusIconForCapture,
  type CaptureProgress,
  type SampleCaptureJob,
} from "@/lib/v2/capture-progress";
import { changeRequestLabel, type WorkspaceMode } from "@/lib/v2/workspace-mode";
import type { Job } from "@/lib/domain";
import { formatWhen } from "@/lib/present";

export type LiveCaptureJob = {
  job: Job;
  hash: string;
  kind: string;
  unitCount: number;
  projectName: string | null;
};

function Chevron() {
  return (
    <span className="cap-row-chevron" aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
        <path d="M6 4l4 4-4 4" />
      </svg>
    </span>
  );
}

function ProgressBar({ progress }: { progress: CaptureProgress }) {
  if (!progress.tones.includes("running")) return null;
  const pct = Math.round(((progress.activeIndex + 0.55) / 6) * 100);
  return (
    <span className="cap-row-prog" aria-hidden="true">
      <i style={{ width: `${Math.min(90, Math.max(20, pct))}%` }} />
    </span>
  );
}

function CaptureRow({
  href,
  title,
  kind,
  whenLabel,
  progress,
  crLabel,
  unitCount,
}: {
  href: string;
  title: string;
  kind: string;
  whenLabel: string;
  progress: CaptureProgress;
  crLabel: string;
  unitCount?: number;
}) {
  const status = plainStatusForCapture(progress, { crLabel, unitCount });
  const icon = statusIconForCapture(progress);
  const bad = progress.tones.includes("failed");

  return (
    <ListRow href={href} className="cap-list-row">
      <StatusIcon status={icon} kind={icon} />
      <span className="cap-row-main">
        <span className="cap-row-title">{title}</span>
        <span className={`cap-row-status cap-status-mobile${bad ? " is-bad" : ""}`}>{status}</span>
      </span>
      <span className="cap-row-kind">
        {kind} · {whenLabel}
      </span>
      <span className={`cap-row-status cap-status-desktop${bad ? " is-bad" : ""}`}>{status}</span>
      <ProgressBar progress={progress} />
      <Chevron />
    </ListRow>
  );
}

export function CaptureJobsPanel({
  liveJobs,
  selectedId,
  workspaceMode,
  crLabel,
}: {
  liveJobs: LiveCaptureJob[];
  selectedId?: string | null;
  workspaceMode: WorkspaceMode;
  crLabel: ReturnType<typeof changeRequestLabel>;
}) {
  void selectedId;
  void workspaceMode;
  const samples = sampleCaptureJobs();
  const useLive = liveJobs.length > 0;

  if (!useLive && samples.length === 0) {
    return (
      <EmptyState title="No capture jobs yet" action={<Link href="/capture">Start a capture</Link>}>
        <p>Send a bot or upload a transcript to see recent captures here.</p>
      </EmptyState>
    );
  }

  const count = useLive ? liveJobs.length : samples.length;

  return (
    <div className="cap-recent">
      <List>
        <ListGroup title="Recent captures" count={count}>
          {useLive
            ? liveJobs.map((row) => {
                const progress = progressForJobStatus(row.job.status, {
                  unitCount: row.unitCount,
                  failure: row.job.failureReason,
                });
                return (
                  <CaptureRow
                    key={row.job.id}
                    href={`/capture?job=${row.job.id}`}
                    title={row.job.transcriptTitle || "Untitled transcript"}
                    kind={row.kind}
                    whenLabel={formatWhen(row.job.createdAt)}
                    progress={progress}
                    crLabel={crLabel}
                    unitCount={row.unitCount}
                  />
                );
              })
            : samples.map((row: SampleCaptureJob) => (
                <CaptureRow
                  key={row.id}
                  href={`/capture?job=${row.id}`}
                  title={row.title}
                  kind={row.kind}
                  whenLabel={row.startedLabel}
                  progress={row.progress}
                  crLabel={crLabel}
                />
              ))}
        </ListGroup>
      </List>
      {!useLive ? (
        <p className="v2-muted" style={{ padding: "8px 16px 14px", fontSize: 12 }}>
          Sample Hearthline / Kilnwatch rows. Sign in and start a capture to replace them with live jobs.
        </p>
      ) : null}
    </div>
  );
}

/** Helper for live jobs mapping — hash from transcript when readable. */
export function kindFromSourceSystem(system: string | null | undefined): string {
  const value = (system ?? "").toLowerCase();
  if (value.includes("meet") || value.includes("recall")) return "Meeting";
  if (value.includes("upload") || value === "") return "Upload";
  return "Document";
}
