// Process memory only. Ingest holds the transcript here until extraction
// finishes, then deletes it. Nothing in this map is written to disk or a database.
const pending = new Map<string, string>();

export function holdTranscript(id: string, text: string): void {
  pending.set(id, text);
}

export function takeTranscript(id: string): string | undefined {
  const text = pending.get(id);
  pending.delete(id);
  return text;
}

export function pendingTranscriptCount(): number {
  return pending.size;
}
