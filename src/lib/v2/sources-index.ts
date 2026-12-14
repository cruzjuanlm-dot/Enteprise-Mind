import { canReadTranscript } from "@/lib/authz";
import type { Actor, Job, KnowledgeUnit, Transcript } from "@/lib/domain";
import type { Repository } from "@/lib/repository";
import { shortSourceHash } from "./evidence-quote";

export type SourceListRow = {
  id: string;
  title: string;
  dateLabel: string | null;
  dateIso: string | null;
  hash: string;
  unitCount: number;
  sourceSystem: string;
  projectId: string | null;
};

export type SourceDetail = SourceListRow & {
  units: { id: string; title: string; unitType: string; reviewState: string }[];
  jobId: string | null;
  jobStatus: string | null;
};

/**
 * Build a Sources table from jobs the actor can already see.
 * Uses existing repository methods only (no new listSources API).
 * Transcript body is never returned — only title, date, hash, and unit counts.
 */
export async function listSourceRows(repo: Repository, actor: Actor, jobs: Job[]): Promise<SourceListRow[]> {
  const seen = new Set<string>();
  const rows: SourceListRow[] = [];

  for (const job of jobs) {
    if (!job.transcriptId || seen.has(job.transcriptId)) continue;
    seen.add(job.transcriptId);
    const transcript = await repo.getTranscript(job.transcriptId);
    if (!transcript) continue;
    if (!canReadTranscript(actor, transcript)) continue;
    const units = await repo.listUnitsForTranscript(job.transcriptId);
    rows.push(rowFromTranscript(transcript, units, job));
  }

  return rows;
}

export async function loadSourceDetail(
  repo: Repository,
  actor: Actor,
  transcriptId: string,
): Promise<SourceDetail | null> {
  const transcript = await repo.getTranscript(transcriptId);
  if (!transcript || !canReadTranscript(actor, transcript)) return null;
  const units = await repo.listUnitsForTranscript(transcriptId);
  const job = await repo.latestJobForTranscript(transcriptId);
  const base = rowFromTranscript(transcript, units, job);
  return {
    ...base,
    jobId: job?.id ?? null,
    jobStatus: job?.status ?? null,
    units: units.map((unit) => ({
      id: unit.id,
      title: unit.title,
      unitType: unit.unitType,
      reviewState: unit.reviewState,
    })),
  };
}

function rowFromTranscript(transcript: Transcript, units: KnowledgeUnit[], job: Job | null): SourceListRow {
  const when = transcript.capturedAt ?? transcript.createdAt;
  return {
    id: transcript.id,
    title: transcript.title || job?.transcriptTitle || "Untitled source",
    dateIso: when,
    dateLabel: when ? formatEtDate(when) : null,
    hash: shortSourceHash(transcript.contentHash),
    unitCount: units.length,
    sourceSystem: transcript.sourceSystem || "upload",
    projectId: transcript.projectId,
  };
}

function formatEtDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "America/New_York",
  });
}
