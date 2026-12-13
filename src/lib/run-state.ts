import fs from "node:fs";
import path from "node:path";
import { parse, stringify } from "yaml";

export const RUN_STATE_PATH = "_control/RUN_STATE.md";

export class StaleRunStateError extends Error {
  readonly code = "stale_run_state";

  constructor(
    public readonly expected: number,
    public readonly actual: number,
  ) {
    super(
      `Stale run state: this write used version ${expected}, but the file is version ${actual}. Read it again and retry.`,
    );
    this.name = "StaleRunStateError";
  }
}

export type RunState = {
  version: number;
  body: string;
};

export function readRunState(markdown: string): RunState {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(markdown);
  if (!match) throw new Error("Run state is missing a version. Expected YAML frontmatter with version.");
  const data = parse(match[1]);
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Run state frontmatter must be a mapping.");
  }
  const version = (data as { version?: unknown }).version;
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1) {
    throw new Error("Run state version must be an integer starting at 1.");
  }
  return { version, body: match[2].replace(/^\n/, "") };
}

export function renderRunState(version: number, body: string): string {
  const front = stringify({ version }, { lineWidth: 0 }).trimEnd();
  const text = body.replace(/^\n/, "").replace(/\s*$/, "");
  return `---\n${front}\n---\n\n${text}\n`;
}

// expectedVersion is the version the writer read. A newer file is rejected.
export function writeRunState(currentMarkdown: string, expectedVersion: number, nextBody: string): string {
  const current = readRunState(currentMarkdown);
  if (current.version !== expectedVersion) {
    throw new StaleRunStateError(expectedVersion, current.version);
  }
  return renderRunState(current.version + 1, nextBody);
}

export function readRunStateFile(root: string): RunState & { markdown: string } {
  const markdown = fs.readFileSync(path.join(root, RUN_STATE_PATH), "utf8");
  return { ...readRunState(markdown), markdown };
}

export function writeRunStateFile(root: string, expectedVersion: number, nextBody: string): string {
  const absolute = path.join(root, RUN_STATE_PATH);
  const current = fs.readFileSync(absolute, "utf8");
  const next = writeRunState(current, expectedVersion, nextBody);
  fs.writeFileSync(absolute, next);
  return next;
}
