import type { JobStatus } from "@/lib/domain";

/** Mirrors StatusIconKind without importing the UI module from lib. */
export type CaptureStatusIcon =
  | "Confirmed"
  | "Proposed"
  | "Unresolved"
  | "Rejected"
  | "Superseded"
  | "Blocked"
  | "Done";

/** Capture pipeline stages shown in the jobs table (mockup order). */
export const CAPTURE_STAGES = ["Capture", "Extract", "Validate", "Triage", "Approve", "Synced"] as const;
export type CaptureStage = (typeof CAPTURE_STAGES)[number];

export type StageTone = "done" | "running" | "waiting" | "failed" | "todo";

export type CaptureProgress = {
  /** Index of the active stage (0–5). Stages before are done unless failed. */
  activeIndex: number;
  tones: StageTone[];
  label: string;
  result: string;
};

/**
 * Plain status line for the Recent captures list (v4 D1).
 * Keeps stage rail labels elsewhere; this is the human wording next to the status icon.
 */
export function plainStatusForCapture(
  progress: CaptureProgress,
  opts?: { crLabel?: string; unitCount?: number },
): string {
  const crLabel = opts?.crLabel ?? "Change request";
  if (progress.tones.includes("failed") || progress.label.toLowerCase().includes("rolled back")) {
    const match = progress.label.match(/(\d+)\s*error/i);
    if (match) return `${match[1]} items need fixing before triage`;
    return "Items need fixing before triage";
  }
  if (progress.tones.every((tone) => tone === "done")) {
    const units = opts?.unitCount ?? Number.parseInt(progress.result, 10);
    if (Number.isFinite(units) && units > 0) return `Done · ${units} units confirmed`;
    return "Done · units confirmed";
  }
  if (progress.activeIndex <= 0 && /duplicate|skipped/i.test(progress.label)) {
    return "Skipped · duplicate";
  }
  if (progress.tones.includes("running") && progress.activeIndex <= 1) {
    if (/2\s*min/i.test(progress.label)) return "Pulling out decisions… about 2 min";
    return "Pulling out decisions…";
  }
  if (progress.activeIndex === 3 || progress.tones[3] === "waiting") {
    const count = opts?.unitCount ?? Number.parseInt(progress.result, 10);
    if (Number.isFinite(count) && count > 0) {
      return `Ready: ${count} candidate${count === 1 ? "" : "s"} to triage`;
    }
    return "Ready for triage";
  }
  if (progress.activeIndex >= 4 || progress.tones[4] === "waiting") {
    return `${crLabel} waiting for review`;
  }
  return progress.label;
}

/** Map capture progress onto a Linear-style StatusIcon kind. */
export function statusIconForCapture(progress: CaptureProgress): CaptureStatusIcon {
  if (progress.tones.includes("failed")) return "Blocked";
  if (progress.tones.every((tone) => tone === "done")) return "Done";
  if (progress.activeIndex >= 4 || progress.tones[4] === "waiting") return "Confirmed";
  if (progress.activeIndex === 3 || progress.tones[3] === "waiting") return "Done";
  if (progress.tones.includes("running") || progress.tones.includes("waiting")) return "Proposed";
  if (/duplicate|skipped/i.test(progress.label)) return "Superseded";
  return "Proposed";
}

/**
 * Map a job status onto the six-stage Capture · Extract · Validate · Triage · Approve · Synced rail.
 * Screen-only presentation — does not change job semantics.
 */
export function progressForJobStatus(status: JobStatus, opts?: { unitCount?: number; failure?: string | null }): CaptureProgress {
  const unitCount = opts?.unitCount ?? 0;
  const tones: StageTone[] = CAPTURE_STAGES.map(() => "todo");

  const markDoneThrough = (index: number) => {
    for (let i = 0; i <= index; i += 1) tones[i] = "done";
  };

  switch (status) {
    case "received":
    case "stored":
      tones[0] = "running";
      return { activeIndex: 0, tones, label: "Capture · storing", result: "—" };
    case "extracting":
      markDoneThrough(0);
      tones[1] = "running";
      return { activeIndex: 1, tones, label: "Extracting", result: "—" };
    case "ready_for_review":
      markDoneThrough(2);
      tones[3] = "waiting";
      return {
        activeIndex: 3,
        tones,
        label: "Triage · waiting on you",
        result: unitCount > 0 ? `${unitCount} candidate${unitCount === 1 ? "" : "s"}` : "Ready",
      };
    case "awaiting_approval":
      markDoneThrough(3);
      tones[4] = "waiting";
      return {
        activeIndex: 4,
        tones,
        label: "Approve · open",
        result: unitCount > 0 ? `${unitCount} unit${unitCount === 1 ? "" : "s"}` : "—",
      };
    case "executing":
      markDoneThrough(4);
      tones[5] = "running";
      return { activeIndex: 5, tones, label: "Syncing", result: "—" };
    case "rolled_back":
      markDoneThrough(2);
      tones[3] = "failed";
      return { activeIndex: 3, tones, label: "Rolled back", result: "Fix in triage" };
    case "failed":
      markDoneThrough(0);
      tones[1] = "done";
      tones[2] = "failed";
      return {
        activeIndex: 2,
        tones,
        label: opts?.failure ? `Failed · ${opts.failure}` : "Failed validation",
        result: "Fix in triage",
      };
    default:
      return { activeIndex: 0, tones, label: status, result: "—" };
  }
}

/** Demo rows for anonymous Capture (Hearthline / Kilnwatch only). */
export type SampleCaptureJob = {
  id: string;
  title: string;
  hash: string;
  kind: "Meeting" | "Document" | "Upload";
  startedLabel: string;
  progress: CaptureProgress;
  project: string;
  model: string;
  standard: string;
  stageLog: { stage: CaptureStage; detail: string; tone: StageTone }[];
};

export function sampleCaptureJobs(): SampleCaptureJob[] {
  const booking: CaptureProgress = {
    activeIndex: 3,
    tones: ["done", "done", "done", "waiting", "todo", "todo"],
    label: "Triage · waiting on you",
    result: "3 candidates",
  };
  const pricing: CaptureProgress = {
    activeIndex: 1,
    tones: ["done", "running", "todo", "todo", "todo", "todo"],
    label: "Extracting · 2 min",
    result: "—",
  };
  const kilnwatch: CaptureProgress = {
    activeIndex: 4,
    tones: ["done", "done", "done", "done", "waiting", "todo"],
    label: "Approve · open",
    result: "3 units",
  };
  const synced: CaptureProgress = {
    activeIndex: 5,
    tones: ["done", "done", "done", "done", "done", "done"],
    label: "Synced to registry",
    result: "2 units",
  };
  const skipped: CaptureProgress = {
    activeIndex: 0,
    tones: ["done", "todo", "todo", "todo", "todo", "todo"],
    label: "Skipped · duplicate SHA-256",
    result: "—",
  };
  const failed: CaptureProgress = {
    activeIndex: 2,
    tones: ["done", "done", "failed", "todo", "todo", "todo"],
    label: "Failed validation · 3 errors",
    result: "Fix in triage",
  };

  return [
    {
      id: "sample-booking",
      title: "Booking API design review",
      hash: "aaeaa2d6",
      kind: "Meeting",
      startedLabel: "Nov 20, 15:00",
      progress: booking,
      project: "Booking API",
      model: "Hosted · metered (Qwedia)",
      standard: "2.0.0",
      stageLog: [
        { stage: "Capture", detail: "15:00–15:41", tone: "done" },
        { stage: "Extract", detail: "15:43 · 3 candidates", tone: "done" },
        { stage: "Validate", detail: "15:44 · 1 warning", tone: "done" },
        { stage: "Triage", detail: "1 conflict, 1 ready", tone: "waiting" },
        { stage: "Approve", detail: "After triage", tone: "todo" },
        { stage: "Synced", detail: "Context DB + MCP", tone: "todo" },
      ],
    },
    {
      id: "sample-pricing",
      title: "Pricing rules workshop",
      hash: "30cc7eb9",
      kind: "Meeting",
      startedLabel: "Nov 18, 14:40",
      progress: pricing,
      project: "Pricing Rules",
      model: "Hosted · metered (Qwedia)",
      standard: "2.0.0",
      stageLog: [
        { stage: "Capture", detail: "14:40–15:05", tone: "done" },
        { stage: "Extract", detail: "Running", tone: "running" },
        { stage: "Validate", detail: "—", tone: "todo" },
        { stage: "Triage", detail: "—", tone: "todo" },
        { stage: "Approve", detail: "—", tone: "todo" },
        { stage: "Synced", detail: "—", tone: "todo" },
      ],
    },
    {
      id: "sample-kilnwatch",
      title: "Kilnwatch release standup",
      hash: "e37eae4c",
      kind: "Document",
      startedLabel: "Nov 21, 16:15",
      progress: kilnwatch,
      project: "Kilnwatch",
      model: "Rules reader (no model)",
      standard: "2.0.0",
      stageLog: [
        { stage: "Capture", detail: "Compile · discarded", tone: "done" },
        { stage: "Extract", detail: "3 candidates", tone: "done" },
        { stage: "Validate", detail: "Passed", tone: "done" },
        { stage: "Triage", detail: "Desk proposals", tone: "done" },
        { stage: "Approve", detail: "Open", tone: "waiting" },
        { stage: "Synced", detail: "Knowledge tree", tone: "todo" },
      ],
    },
    {
      id: "sample-synced",
      title: "Sensor firmware hold-point note",
      hash: "c90e4a12",
      kind: "Upload",
      startedLabel: "Nov 19, 09:30",
      progress: synced,
      project: "Sensor firmware review",
      model: "Hosted · metered (Qwedia)",
      standard: "2.0.0",
      stageLog: [
        { stage: "Capture", detail: "Stored", tone: "done" },
        { stage: "Extract", detail: "2 candidates", tone: "done" },
        { stage: "Validate", detail: "Passed", tone: "done" },
        { stage: "Triage", detail: "Accepted", tone: "done" },
        { stage: "Approve", detail: "Committed", tone: "done" },
        { stage: "Synced", detail: "Context DB + MCP", tone: "done" },
      ],
    },
    {
      id: "sample-dup",
      title: "Booking API design review",
      hash: "aaeaa2d6",
      kind: "Upload",
      startedLabel: "Nov 20, 16:20",
      progress: skipped,
      project: "Booking API",
      model: "—",
      standard: "2.0.0",
      stageLog: [
        { stage: "Capture", detail: "Duplicate hash", tone: "done" },
        { stage: "Extract", detail: "Skipped", tone: "todo" },
        { stage: "Validate", detail: "—", tone: "todo" },
        { stage: "Triage", detail: "—", tone: "todo" },
        { stage: "Approve", detail: "—", tone: "todo" },
        { stage: "Synced", detail: "—", tone: "todo" },
      ],
    },
    {
      id: "sample-failed",
      title: "Monday sensor review",
      hash: "2f6c88b1",
      kind: "Meeting",
      startedLabel: "Nov 17, 15:00",
      progress: failed,
      project: "Sensor firmware review",
      model: "Hosted · metered (Qwedia)",
      standard: "2.0.0",
      stageLog: [
        { stage: "Capture", detail: "Stored", tone: "done" },
        { stage: "Extract", detail: "4 candidates", tone: "done" },
        { stage: "Validate", detail: "3 errors", tone: "failed" },
        { stage: "Triage", detail: "—", tone: "todo" },
        { stage: "Approve", detail: "—", tone: "todo" },
        { stage: "Synced", detail: "—", tone: "todo" },
      ],
    },
  ];
}
