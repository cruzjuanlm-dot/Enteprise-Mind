import fs from "node:fs";
import path from "node:path";
import type { UnitIndexEntry } from "@/lib/unit-index";
import { normalizeStatus } from "./context-units";

export type ChangeLogEntry = {
  id: string;
  date: string;
  kind: "status" | "supersession" | "structural" | "derived";
  title: string;
  detail: string;
  unitId: string | null;
  source: "change-log" | "unit-frontmatter";
};

export type ChangeLogResult = {
  entries: ChangeLogEntry[];
  note: string | null;
};

export type ChangeLogDayGroup = {
  /** Sortable day key YYYY-MM-DD. */
  dayKey: string;
  /** Display label: Today / Yesterday / Dec 11. */
  label: string;
  entries: ChangeLogEntry[];
};

export const CHANGE_LOG_READONLY_NOTE =
  "Nothing here can be edited. To undo, propose a new change.";

/**
 * Fixture approved-change rows when the working tree has no change-log index (flag F4).
 * Hearthline / Kilnwatch only — layout filler from the design mockups is not copied.
 */
export function fixtureChangeLogEntries(now = new Date()): ChangeLogEntry[] {
  const today = isoDay(now);
  const yesterday = isoDay(new Date(now.getTime() - 86_400_000));
  const earlier = isoDay(new Date(now.getTime() - 7 * 86_400_000));
  return [
    {
      id: "fixture:cr-booking-api",
      date: today,
      kind: "status",
      title: "Change request approved · Booking API",
      detail: "URL versioning and reservation hold are now Confirmed",
      unitId: "HRT-BKG-aaeaa2d6-DEC-01",
      source: "unit-frontmatter",
    },
    {
      id: "fixture:cr-pricing",
      date: yesterday,
      kind: "status",
      title: "Change request approved · Pricing rules",
      detail: "Promotions do not stack with partner discounts",
      unitId: "HRT-PRC-30cc7eb9-DEC-01",
      source: "unit-frontmatter",
    },
    {
      id: "fixture:onto-glaze",
      date: earlier,
      kind: "structural",
      title: "Ontology updated",
      detail: "Glaze Notebook stays proposed until it connects to Kilnwatch curves",
      unitId: null,
      source: "change-log",
    },
  ];
}

function isoDay(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Chronological feed from `_control/change-logs/` when present, plus events
 * derived from unit frontmatter (status + supersedes + meeting_date).
 */
export function buildChangeLog(options: {
  root: string;
  units: UnitIndexEntry[];
}): ChangeLogResult {
  const fileEntries = readChangeLogFiles(options.root);
  const derived = deriveFromUnits(options.units);
  const entries = [...fileEntries, ...derived].sort((left, right) => {
    const byDate = right.date.localeCompare(left.date);
    if (byDate !== 0) return byDate;
    return left.title.localeCompare(right.title);
  });

  const note =
    fileEntries.length === 0
      ? "No append-only change-log files were readable in this working tree. Status and supersession rows below are derived from unit frontmatter (meeting_date / status / supersedes). Git history remains the authoritative version log."
      : derived.length > 0
        ? "Structural notes come from `_control/change-logs/`. Status and supersession rows are derived from unit frontmatter."
        : null;

  return { entries, note };
}

/**
 * Group change-log entries by calendar day (newest day first).
 * Pure helper for the v4 Change log screen (H1).
 */
export function groupChangeLogByDay(
  entries: ChangeLogEntry[],
  now = new Date(),
): ChangeLogDayGroup[] {
  const buckets = new Map<string, ChangeLogEntry[]>();
  for (const entry of entries) {
    const dayKey = entry.date.slice(0, 10);
    const list = buckets.get(dayKey) ?? [];
    list.push(entry);
    buckets.set(dayKey, list);
  }

  return [...buckets.entries()]
    .sort((left, right) => right[0].localeCompare(left[0]))
    .map(([dayKey, dayEntries]) => ({
      dayKey,
      label: dayLabelForKey(dayKey, now),
      entries: dayEntries,
    }));
}

function dayLabelForKey(dayKey: string, now: Date): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayKey);
  if (!match) return dayKey;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const target = Date.UTC(y, m - 1, d);
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const diffDays = Math.round((today - target) / 86_400_000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  const date = new Date(target);
  const sameYear = y === now.getUTCFullYear();
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
    timeZone: "UTC",
  });
}

function readChangeLogFiles(root: string): ChangeLogEntry[] {
  const directory = path.join(root, "_control/change-logs");
  if (!fs.existsSync(directory)) return [];
  const entries: ChangeLogEntry[] = [];
  for (const name of fs.readdirSync(directory).sort()) {
    if (!name.startsWith("change-log-") || !name.endsWith(".md")) continue;
    const absolute = path.join(directory, name);
    if (!fs.statSync(absolute).isFile()) continue;
    const text = fs.readFileSync(absolute, "utf8");
    entries.push(...parseChangeLogMarkdown(name, text));
  }
  return entries;
}

export function parseChangeLogMarkdown(fileName: string, text: string): ChangeLogEntry[] {
  const entries: ChangeLogEntry[] = [];
  const lines = text.split("\n");
  for (const line of lines) {
    const match = /^-\s+(\d{4}-\d{2}-\d{2}):\s+(.+)$/.exec(line.trim());
    if (!match) continue;
    const date = match[1]!;
    const detail = match[2]!;
    entries.push({
      id: `file:${fileName}:${date}:${detail.slice(0, 40)}`,
      date,
      kind: "structural",
      title: "Structural note",
      detail,
      unitId: null,
      source: "change-log",
    });
  }
  return entries;
}

export function deriveFromUnits(units: UnitIndexEntry[]): ChangeLogEntry[] {
  const entries: ChangeLogEntry[] = [];
  for (const unit of units) {
    const date = unit.meetingDate ?? "1970-01-01";
    const status = normalizeStatus(unit.status);
    entries.push({
      id: `status:${unit.id}`,
      date,
      kind: status === "Confirmed" || status === "Proposed" ? "status" : "derived",
      title: `${status} · ${unit.type}`,
      detail: unit.title,
      unitId: unit.id,
      source: "unit-frontmatter",
    });
    if (unit.supersedes) {
      entries.push({
        id: `supersede:${unit.id}`,
        date,
        kind: "supersession",
        title: `Supersedes ${unit.supersedes}`,
        detail: `${unit.id} replaces ${unit.supersedes}`,
        unitId: unit.id,
        source: "unit-frontmatter",
      });
    }
  }
  return entries;
}
