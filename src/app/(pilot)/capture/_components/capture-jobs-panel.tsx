import Link from "next/link";
import { Button, Card, CardBody, CardHeader, EmptyState, Table, TableBody, TableHead, TableRow } from "@/components/v2";
import {
  CAPTURE_STAGES,
  progressForJobStatus,
  sampleCaptureJobs,
  type CaptureProgress,
  type SampleCaptureJob,
  type StageTone,
} from "@/lib/v2/capture-progress";
import { shortSourceHash } from "@/lib/v2/evidence-quote";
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

function toneClass(tone: StageTone): string {
  if (tone === "done") return "d";
  if (tone === "running") return "r";
  if (tone === "waiting") return "w";
  if (tone === "failed") return "f";
  return "";
}

function ProgressRail({ progress }: { progress: CaptureProgress }) {
  return (
    <span className="v2-prog" aria-label={progress.label}>
      {CAPTURE_STAGES.map((stage, index) => (
        <i key={stage} className={toneClass(progress.tones[index] ?? "todo")} title={stage} />
      ))}
    </span>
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
  const samples = sampleCaptureJobs();
  const useLive = liveJobs.length > 0;
  const selectedLive = useLive ? liveJobs.find((row) => row.job.id === selectedId) ?? liveJobs[0] : null;
  const selectedSample = !useLive ? samples.find((row) => row.id === selectedId) ?? samples[0] : null;

  if (!useLive && samples.length === 0) {
    return (
      <EmptyState title="No capture jobs yet" action={<Link href="/capture">Start a capture</Link>}>
        <p>Send a bot or upload a transcript to see stages here.</p>
      </EmptyState>
    );
  }

  return (
    <div className="v2-capture-jobs">
      <Card>
        <CardHeader title="Capture jobs" meta="Stages: Capture · Extract · Validate · Triage · Approve · Synced" />
        <Table>
          <TableHead>
            <tr>
              <th>Source</th>
              <th>Kind</th>
              <th>Started (ET)</th>
              <th>Progress</th>
              <th>Result</th>
            </tr>
          </TableHead>
          <TableBody>
            {useLive
              ? liveJobs.map((row) => {
                  const progress = progressForJobStatus(row.job.status, {
                    unitCount: row.unitCount,
                    failure: row.job.failureReason,
                  });
                  const selected = (selectedLive?.job.id ?? "") === row.job.id;
                  return (
                    <TableRow key={row.job.id} selected={selected}>
                      <td>
                        <Link href={`/capture?job=${row.job.id}`} className="v2-ink" style={{ fontWeight: 500, textDecoration: "none" }}>
                          {row.job.transcriptTitle || "Untitled transcript"}
                        </Link>
                        <div className="v2-sha" style={{ marginTop: 4 }}>
                          {row.hash}
                        </div>
                      </td>
                      <td className="v2-muted">{row.kind}</td>
                      <td className="v2-muted">
                        <time dateTime={row.job.createdAt}>{formatWhen(row.job.createdAt)}</time>
                      </td>
                      <td>
                        <ProgressRail progress={progress} />
                        <div
                          style={{ marginTop: 6, fontSize: 12 }}
                          className={progress.tones.includes("failed") ? "v2-bad" : progress.tones.includes("waiting") ? "v2-warn" : "v2-muted"}
                        >
                          {progress.label}
                        </div>
                      </td>
                      <td>{progress.result}</td>
                    </TableRow>
                  );
                })
              : samples.map((row) => {
                  const selected = (selectedSample?.id ?? "") === row.id;
                  return (
                    <TableRow key={row.id} selected={selected}>
                      <td>
                        <Link href={`/capture?job=${row.id}`} className="v2-ink" style={{ fontWeight: 500, textDecoration: "none" }}>
                          {row.title}
                        </Link>
                        <div className="v2-sha" style={{ marginTop: 4 }}>
                          {row.hash}
                        </div>
                      </td>
                      <td className="v2-muted">{row.kind}</td>
                      <td className="v2-muted">{row.startedLabel}</td>
                      <td>
                        <ProgressRail progress={row.progress} />
                        <div
                          style={{ marginTop: 6, fontSize: 12 }}
                          className={row.progress.tones.includes("failed") ? "v2-bad" : row.progress.tones.includes("waiting") ? "v2-warn" : "v2-muted"}
                        >
                          {row.progress.label}
                        </div>
                      </td>
                      <td>{row.progress.result}</td>
                    </TableRow>
                  );
                })}
          </TableBody>
        </Table>
        {!useLive ? (
          <p className="v2-muted" style={{ padding: "10px 16px 14px", fontSize: 12.5 }}>
            Sample Hearthline / Kilnwatch rows. Sign in and start a capture to replace them with live jobs.
          </p>
        ) : null}
      </Card>

      {selectedLive ? (
        <LiveJobDetail row={selectedLive} crLabel={crLabel} workspaceMode={workspaceMode} />
      ) : selectedSample ? (
        <SampleJobDetail job={selectedSample} crLabel={crLabel} />
      ) : null}
    </div>
  );
}

function LiveJobDetail({
  row,
  crLabel,
}: {
  row: LiveCaptureJob;
  crLabel: string;
  workspaceMode: WorkspaceMode;
}) {
  const progress = progressForJobStatus(row.job.status, { unitCount: row.unitCount, failure: row.job.failureReason });
  const status =
    row.job.status === "ready_for_review"
      ? "In triage"
      : row.job.status === "failed"
        ? "Failed"
        : row.job.status === "awaiting_approval"
          ? crLabel
          : "In progress";

  return (
    <Card>
      <CardHeader
        title={row.job.transcriptTitle || "Capture job"}
        meta={<span className={`v2-chip ${row.job.status === "failed" ? "v2-st-rejected" : "v2-st-proposed"}`}>{status}</span>}
      />
      <CardBody style={{ paddingTop: 6 }}>
        <dl className="v2-kv">
          <dt>job_id</dt>
          <dd className="v2-id">{shortSourceHash(row.job.id)}</dd>
          <dt>source</dt>
          <dd className="v2-id">{row.hash}</dd>
          <dt>project</dt>
          <dd>{row.projectName ?? "Unassigned"}</dd>
          <dt>kind</dt>
          <dd>{row.kind}</dd>
          <dt>standard</dt>
          <dd className="v2-id">2.0.0</dd>
        </dl>
        <div className="v2-lbl" style={{ margin: "16px 0 8px" }}>
          Stage log
        </div>
        {CAPTURE_STAGES.map((stage, index) => (
          <div key={stage} className="v2-stage-row">
            <span className={`v2-stage-mark ${toneClass(progress.tones[index] ?? "todo")}`} />
            <b className="v2-stage-name">{stage}</b>
            <span className="v2-muted">
              {index === progress.activeIndex ? progress.label : progress.tones[index] === "done" ? "Done" : "—"}
            </span>
          </div>
        ))}
        <div style={{ marginTop: 14 }}>
          <Button
            href={
              row.job.status === "ready_for_review" || row.unitCount > 0
                ? "/triage"
                : row.job.transcriptId
                  ? `/sources/${row.job.transcriptId}`
                  : "/sources"
            }
            variant="primary"
            className="cap-detail-cta"
          >
            {row.job.status === "ready_for_review" ? `Open triage · ${row.unitCount || ""}` : "Open source"}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

function SampleJobDetail({ job, crLabel }: { job: SampleCaptureJob; crLabel: string }) {
  return (
    <Card>
      <CardHeader
        title={job.title}
        meta={
          <span className={`v2-chip ${job.progress.tones.includes("failed") ? "v2-st-rejected" : "v2-st-proposed"}`}>
            {job.progress.tones.includes("waiting") ? "In triage" : job.progress.label.split(" · ")[0]}
          </span>
        }
      />
      <CardBody style={{ paddingTop: 6 }}>
        <dl className="v2-kv">
          <dt>source_id</dt>
          <dd className="v2-id">{job.hash}</dd>
          <dt>project</dt>
          <dd>{job.project}</dd>
          <dt>model</dt>
          <dd>{job.model}</dd>
          <dt>standard</dt>
          <dd className="v2-id">{job.standard}</dd>
        </dl>
        <div className="v2-lbl" style={{ margin: "16px 0 8px" }}>
          Stage log
        </div>
        {job.stageLog.map((entry) => (
          <div key={entry.stage} className="v2-stage-row">
            <span className={`v2-stage-mark ${toneClass(entry.tone)}`} />
            <b className="v2-stage-name">{entry.stage}</b>
            <span className="v2-muted">
              {entry.stage === "Approve" ? entry.detail.replace("Draft PR", crLabel).replace("Change request", crLabel) : entry.detail}
            </span>
          </div>
        ))}
        <div style={{ marginTop: 14 }}>
          <Button href="/triage" variant="primary" className="cap-detail-cta">
            Open triage · {job.progress.result.includes("candidate") ? job.progress.result.replace(/\D/g, "") || "3" : "3"}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

/** Helper for live jobs mapping — hash from transcript when readable. */
export function kindFromSourceSystem(system: string | null | undefined): string {
  const value = (system ?? "").toLowerCase();
  if (value.includes("meet") || value.includes("recall")) return "Meeting";
  if (value.includes("upload") || value === "") return "Upload";
  return "Document";
}
