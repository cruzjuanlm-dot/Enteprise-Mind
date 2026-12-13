import { deskSnapshot } from "@/lib/desk/store";
import { SAMPLE_ITEMS } from "@/lib/hearthline-fixtures";

export type WaitingOnYouBreakdown = {
  pendingReviews: number;
  questionsToOwner: number;
  unownedItems: number;
};

export type WaitingOnYouItem = {
  id: string;
  title: string;
  kind: "review" | "question" | "unowned";
  href: string;
};

/**
 * Fixture for unowned items until a repository query exists.
 * Named clearly so Phase 3B can replace it without hunting call sites.
 */
export const WAITING_ON_YOU_UNOWNED_FIXTURE: WaitingOnYouItem[] = [
  {
    id: "fixture.unowned.kilnwatch-term",
    title: "Kilnwatch term needs an owner (Hearthline fixture)",
    kind: "unowned",
    href: "/triage",
  },
];

export function waitingOnYouTotal(parts: WaitingOnYouBreakdown): number {
  return parts.pendingReviews + parts.questionsToOwner + parts.unownedItems;
}

/** Pure helper: sum only the three allowed buckets (not assigned tasks). */
export function selectWaitingOnYouCount(parts: WaitingOnYouBreakdown): number {
  return waitingOnYouTotal(parts);
}

/**
 * Build the Waiting-on-you count from session desk proposals, sample open questions,
 * and the named unowned fixture. Assigned tasks are intentionally excluded.
 */
export function selectWaitingOnYou(): {
  breakdown: WaitingOnYouBreakdown;
  total: number;
  items: WaitingOnYouItem[];
} {
  const proposed = deskSnapshot().proposals.filter((proposal) => proposal.status === "proposed");
  const questions = SAMPLE_ITEMS.filter((item) => item.type === "OQ" && item.status === "Unresolved");

  const items: WaitingOnYouItem[] = [
    ...proposed.map((proposal) => ({
      id: proposal.id,
      title: proposal.title,
      kind: "review" as const,
      href: `/triage?tab=reviews&id=${encodeURIComponent(proposal.id)}`,
    })),
    ...questions.map((item) => ({
      id: item.id,
      title: item.title,
      kind: "question" as const,
      href: `/triage?tab=conflicts&id=${encodeURIComponent(item.id)}`,
    })),
    ...WAITING_ON_YOU_UNOWNED_FIXTURE,
  ];

  const breakdown: WaitingOnYouBreakdown = {
    pendingReviews: proposed.length,
    questionsToOwner: questions.length,
    unownedItems: WAITING_ON_YOU_UNOWNED_FIXTURE.length,
  };

  return { breakdown, total: selectWaitingOnYouCount(breakdown), items };
}
