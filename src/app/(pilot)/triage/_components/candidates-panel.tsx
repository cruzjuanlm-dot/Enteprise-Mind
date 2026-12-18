"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EmptyState } from "@/components/v2";
import type { EvidenceQuote } from "@/lib/v2/evidence-quote";
import { isTypingTarget, mapTriageKey, neighborId } from "@/lib/v2/triage-keys";
import { sampleTriageCandidates, sampleTriageFinding, type TriageFinding } from "@/lib/v2/triage-fixtures";
import { changeRequestLabel } from "@/lib/v2/workspace-mode";
import { CandidateList } from "./candidate-list";
import { ConflictDetail } from "./conflict-detail";

export function CandidatesPanel({
  selectedId,
  liveEvidence,
  crLabel,
}: {
  selectedId?: string | null;
  liveEvidence?: EvidenceQuote | null;
  crLabel: ReturnType<typeof changeRequestLabel>;
}) {
  const router = useRouter();
  const candidates = useMemo(() => sampleTriageCandidates(), []);
  const conflicts = useMemo(() => candidates.filter((row) => row.bucket === "conflicts"), [candidates]);
  const validation = useMemo(() => candidates.filter((row) => row.bucket === "validation"), [candidates]);
  const ready = useMemo(() => candidates.filter((row) => row.bucket === "ready"), [candidates]);
  const orderedIds = useMemo(
    () => [...conflicts, ...validation, ...ready].map((row) => row.id),
    [conflicts, validation, ready],
  );

  const initialId =
    (selectedId && orderedIds.includes(selectedId) ? selectedId : null) ??
    conflicts[0]?.id ??
    orderedIds[0] ??
    "";

  const [activeId, setActiveId] = useState(initialId);
  const [mobileDetail, setMobileDetail] = useState(Boolean(selectedId));

  useEffect(() => {
    if (selectedId && orderedIds.includes(selectedId)) {
      setActiveId(selectedId);
      setMobileDetail(true);
    }
  }, [selectedId, orderedIds]);

  const select = useCallback(
    (id: string, opts?: { push?: boolean }) => {
      setActiveId(id);
      setMobileDetail(true);
      if (opts?.push !== false) {
        router.push(`/triage?c=${encodeURIComponent(id)}`, { scroll: false });
      }
    },
    [router],
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const action = mapTriageKey(event.key, { typing: isTypingTarget(event.target) });
      if (!action) return;
      event.preventDefault();
      if (action.type === "move") {
        const next = neighborId(orderedIds, activeId, action.direction);
        if (next) select(next);
        return;
      }
      const button = document.querySelector<HTMLButtonElement>(`[data-triage-action="${action.index}"]`);
      button?.click();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeId, orderedIds, select]);

  if (candidates.length === 0) {
    return (
      <EmptyState title="No candidates in triage" action={<Link href="/capture">Open capture</Link>}>
        <p>When capture proposes overlapping units, they appear here.</p>
      </EmptyState>
    );
  }

  const selected = candidates.find((row) => row.id === activeId) ?? candidates[0]!;
  const baseFinding = sampleTriageFinding();
  const finding: TriageFinding = liveEvidence?.quote
    ? {
        ...baseFinding,
        candidate: {
          ...baseFinding.candidate,
          evidence: {
            ...baseFinding.candidate.evidence,
            quote: liveEvidence.quote,
            timestamp: liveEvidence.timestamp ?? baseFinding.candidate.evidence.timestamp,
          },
        },
      }
    : selected.bucket === "conflicts" && selected.id !== baseFinding.candidate.id
      ? {
          ...baseFinding,
          summary: selected.title,
          candidate: {
            ...baseFinding.candidate,
            id: selected.id,
            title: selected.title,
            status: selected.item.status,
          },
        }
      : baseFinding;

  const conflictIndex = Math.max(1, conflicts.findIndex((row) => row.id === selected.id) + 1);
  const showDetail = mobileDetail || Boolean(selectedId);

  return (
    <div className={`tri-split${showDetail ? " is-detail" : ""}`}>
      <CandidateList
        conflicts={conflicts}
        validation={validation}
        ready={ready}
        selectedId={selected.id}
      />
      <ConflictDetail
        finding={finding}
        crLabel={crLabel}
        conflictIndex={selected.bucket === "conflicts" ? conflictIndex : 1}
        conflictTotal={Math.max(conflicts.length, 1)}
        backHref="/triage"
      />
    </div>
  );
}
