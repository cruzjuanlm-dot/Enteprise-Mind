import { canReadTranscript } from "@/lib/authz";
import type { Actor, Job, KnowledgeUnit, Transcript } from "@/lib/domain";
import { SAMPLE_ITEMS, SAMPLE_MEETINGS } from "@/lib/hearthline-fixtures";
import type { Repository } from "@/lib/repository";
import { shortSourceHash } from "./evidence-quote";

export type SourceKind = "Meeting" | "Document" | "Upload";

export type SourceListRow = {
  id: string;
  title: string;
  dateLabel: string | null;
  dateIso: string | null;
  hash: string;
  unitCount: number;
  /** Raw source_system string from the transcript or fixture. */
  sourceSystem: string;
  /** Display kind for the Sources list (Meeting / Document / Upload). */
  kind: SourceKind;
  projectId: string | null;
};

export type SourceDetail = SourceListRow & {
  units: { id: string; title: string; unitType: string; reviewState: string }[];
  jobId: string | null;
  jobStatus: string | null;
};

export const SOURCES_PRIVACY_NOTE =
  "Transcripts are stored privately. Units show short quotes only.";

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

/** Map transcript source_system to the Sources list kind chip. */
export function sourceKindFromSystem(system: string | null | undefined): SourceKind {
  const value = (system ?? "").toLowerCase();
  if (value.includes("meet") || value.includes("recall") || value.includes("meeting")) return "Meeting";
  if (value.includes("upload") || value === "") return "Upload";
  return "Document";
}

/**
 * Fixture source rows from Hearthline sample meetings (flag F3).
 * Short IDs come from SAMPLE_ITEMS source hashes via shortSourceHash.
 */
export function fixtureSourceRows(now = new Date()): SourceListRow[] {
  return SAMPLE_MEETINGS.map((meeting) => {
    const items = SAMPLE_ITEMS.filter((item) => item.meeting === meeting.title);
    const sourceId = items[0]?.sourceId ?? meeting.id;
    const hash = shortSourceHash(sourceId);
    return {
      id: meeting.id,
      title: meeting.title,
      dateIso: meeting.startsAt,
      dateLabel: formatSourceDateLabel(meeting.startsAt, now),
      hash,
      unitCount: items.length,
      sourceSystem: "meeting",
      kind: "Meeting" as const,
      projectId: meeting.projectId,
    };
  });
}

/** Compact list date: Today / Yesterday / Dec 11 (no year when current year). */
export function formatSourceDateLabel(iso: string, now = new Date()): string {
  const date = parseDateOnly(iso);
  if (!date) return iso.slice(0, 10);

  const today = startOfDay(now);
  const target = startOfDay(date);
  const diffDays = Math.round((today.getTime() - target.getTime()) / 86_400_000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";

  const sameYear = date.getUTCFullYear() === now.getUTCFullYear();
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
    timeZone: "UTC",
  });
}

function rowFromTranscript(transcript: Transcript, units: KnowledgeUnit[], job: Job | null): SourceListRow {
  const when = transcript.capturedAt ?? transcript.createdAt;
  const sourceSystem = transcript.sourceSystem || "upload";
  return {
    id: transcript.id,
    title: transcript.title || job?.transcriptTitle || "Untitled source",
    dateIso: when,
    dateLabel: when ? formatSourceDateLabel(when) : null,
    hash: shortSourceHash(transcript.contentHash),
    unitCount: units.length,
    sourceSystem,
    kind: sourceKindFromSystem(sourceSystem),
    projectId: transcript.projectId,
  };
}

function parseDateOnly(iso: string): Date | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split("-").map(Number);
    if (!y || !m || !d) return null;
    return new Date(Date.UTC(y, m - 1, d));
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

function startOfDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}
