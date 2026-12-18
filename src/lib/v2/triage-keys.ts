/** Pure keyboard map for Triage › Candidates (E3). */

export type TriageKeyAction =
  | { type: "action"; index: 1 | 2 | 3 }
  | { type: "move"; direction: "next" | "prev" };

/**
 * Map a key event to a triage action.
 * Keys 1/2/3 pick actions; J next / K previous.
 * Returns null while typing in an input-like target, or for unrelated keys.
 */
export function mapTriageKey(
  key: string,
  opts?: { typing?: boolean },
): TriageKeyAction | null {
  if (opts?.typing) return null;
  const normalized = key.length === 1 ? key.toLowerCase() : key;
  if (normalized === "1") return { type: "action", index: 1 };
  if (normalized === "2") return { type: "action", index: 2 };
  if (normalized === "3") return { type: "action", index: 3 };
  if (normalized === "j") return { type: "move", direction: "next" };
  if (normalized === "k") return { type: "move", direction: "prev" };
  return null;
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== "object") return false;
  const el = target as {
    tagName?: string;
    isContentEditable?: boolean;
    closest?: (selector: string) => unknown;
  };
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (el.isContentEditable) return true;
  if (typeof el.closest === "function") {
    return Boolean(el.closest("input, textarea, select, [contenteditable='true']"));
  }
  return false;
}

export function neighborId(ids: string[], currentId: string, direction: "next" | "prev"): string | null {
  if (ids.length === 0) return null;
  const index = ids.indexOf(currentId);
  if (index < 0) return ids[0] ?? null;
  const next = direction === "next" ? index + 1 : index - 1;
  if (next < 0 || next >= ids.length) return ids[index] ?? null;
  return ids[next] ?? null;
}
