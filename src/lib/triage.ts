import fs from "node:fs";
import path from "node:path";

export const TRIAGE_HEADER = `# Triage

Claims that were extracted and did not become a knowledge unit.
Append one bullet per claim. Do not paste transcript text.

`;

export type TriageClaim = {
  projectId: string;
  sourceId: string;
  kind: string;
  title: string;
};

/**
 * File record for solenoidal continuity.
 * TODO: mirror these bullets into a database table when a triage relation exists.
 * That table must store the same fields and must not store transcript text.
 */
export function nextTriageText(existing: string, claims: TriageClaim[]): string {
  if (claims.length === 0) return existing;
  const lines = claims
    .map((claim) => `- ${claim.projectId} ${claim.sourceId} ${claim.kind} ${claim.title}`)
    .filter((line) => !existing.includes(line));
  if (lines.length === 0) return existing;
  const next = existing.endsWith("\n") ? existing : `${existing}\n`;
  return `${next}${lines.join("\n")}\n`;
}

export function appendTriage(root: string, claims: TriageClaim[]): void {
  if (claims.length === 0) return;
  const file = path.join(root, "_control/triage.md");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const existing = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : TRIAGE_HEADER;
  const next = nextTriageText(existing, claims);
  if (next === existing) return;
  fs.writeFileSync(file, next);
}
