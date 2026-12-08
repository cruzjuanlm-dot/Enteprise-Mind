import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export type SequenceItem = {
  project: string;
  source: string;
  type: string;
  seq: number;
};

export type AppendOnlyFile = {
  path: string;
  previous: string | null;
  current: string | null;
};

const APPEND_ONLY = [/^_control\/ledgers\/ledger-.*\.md$/, /^_control\/change-logs\/change-log-.*\.md$/];

export function sequenceGapMessages(items: SequenceItem[]): string[] {
  const groups = new Map<string, number[]>();
  for (const item of items) {
    const key = `${item.project}\0${item.source}\0${item.type}`;
    const list = groups.get(key) ?? [];
    list.push(item.seq);
    groups.set(key, list);
  }
  const messages: string[] = [];
  for (const [key, values] of groups) {
    const sorted = [...values].sort((left, right) => left - right);
    const contiguous = sorted.every((value, index) => value === index + 1);
    if (!contiguous) {
      const [project, source, type] = key.split("\0");
      messages.push(`sequence gap ${project}-${source}-${type}: ${sorted.join(",")}`);
    }
  }
  return messages.sort();
}

export function ledgerMismatchMessages(sourceIds: Iterable<string>, ledgerText: string): string[] {
  const missing = [...new Set(sourceIds)].filter((sourceId) => sourceId && !ledgerText.includes(sourceId)).sort();
  return missing.map((sourceId) => `source ${sourceId} has items but no ledger row`);
}

export function appendOnlyMessages(files: AppendOnlyFile[]): string[] {
  const messages: string[] = [];
  for (const file of files) {
    if (file.previous === null) continue;
    if (file.current === null) {
      messages.push(`append-only file deleted: ${file.path}`);
      continue;
    }
    if (!file.current.startsWith(file.previous.replace(/\n$/, ""))) {
      messages.push(`append-only file changed above its end: ${file.path}`);
    }
  }
  return messages;
}

export function readLedgerText(root: string): string {
  const directory = path.join(root, "_control/ledgers");
  if (!fs.existsSync(directory)) return "";
  return fs
    .readdirSync(directory)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((name) => fs.readFileSync(path.join(directory, name), "utf8"))
    .join("\n");
}

export function appendOnlyPaths(root: string): string[] {
  const found: string[] = [];
  for (const directory of ["_control/ledgers", "_control/change-logs"]) {
    const absolute = path.join(root, directory);
    if (!fs.existsSync(absolute)) continue;
    for (const name of fs.readdirSync(absolute)) {
      const relative = `${directory}/${name}`;
      if (APPEND_ONLY.some((pattern) => pattern.test(relative))) found.push(relative);
    }
  }
  return found.sort();
}

export function gitFileAtHead(root: string, relative: string): string | null {
  try {
    return execFileSync("git", ["show", `HEAD:${relative}`], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    return null;
  }
}

export function appendOnlyWorkingTree(root: string): { file: string; message: string }[] {
  const files = appendOnlyPaths(root).map((relative) => {
    const absolute = path.join(root, relative);
    return {
      path: relative,
      previous: gitFileAtHead(root, relative),
      current: fs.existsSync(absolute) ? fs.readFileSync(absolute, "utf8") : null,
    };
  });
  return appendOnlyMessages(files).map((message) => {
    const separator = message.indexOf(": ");
    const file = separator === -1 ? "_control" : message.slice(separator + 2);
    return { file, message };
  });
}

const LEDGER_HEADER = "# Ledger 2026\n\nAppend-only. One line per structural note. Do not paste a transcript.\n";

export function currentLedgerName(root: string): string {
  const directory = path.join(root, "_control/ledgers");
  if (!fs.existsSync(directory)) return "ledger-2026.md";
  const names = fs
    .readdirSync(directory)
    .filter((name) => name.startsWith("ledger-") && name.endsWith(".md"))
    .sort();
  return names.at(-1) ?? "ledger-2026.md";
}

export function ledgerTextWithSource(current: string, sourceId: string, note: string, day: string): string {
  const base = current.length > 0 ? current : LEDGER_HEADER;
  if (base.includes(sourceId)) return base;
  const line = `- ${day}: Processed \`${sourceId}\`. ${note}\n`;
  return base.endsWith("\n") ? `${base}${line}` : `${base}\n${line}`;
}

export function appendLedgerSource(root: string, sourceId: string, note: string, day = new Date().toISOString().slice(0, 10)): void {
  const directory = path.join(root, "_control/ledgers");
  fs.mkdirSync(directory, { recursive: true });
  const filename = currentLedgerName(root);
  const absolute = path.join(directory, filename);
  const current = fs.existsSync(absolute) ? fs.readFileSync(absolute, "utf8") : "";
  const next = ledgerTextWithSource(current, sourceId, note, day);
  if (next === current) return;
  fs.writeFileSync(absolute, next);
}
