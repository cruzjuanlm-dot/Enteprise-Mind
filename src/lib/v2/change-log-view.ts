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
