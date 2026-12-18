import { cookies } from "next/headers";
import { Suspense, type ReactNode } from "react";
import { deskSnapshot } from "@/lib/desk/store";
import { captureQueue } from "@/lib/hearthline-fixtures";
import { roleLabel } from "@/lib/present";
import { getContext } from "@/lib/session";
import { selectTasksNavCount } from "@/lib/v2/select-work";
import { sampleResolvedCount, sampleTriageCandidates } from "@/lib/v2/triage-fixtures";
import { selectWaitingOnYou } from "@/lib/v2/waiting-on-you";
import { STANDARD_LABEL, STANDARD_SYNC_LABEL } from "@/lib/v2/standard-version";
import { displayMode, WORKSPACE_MODE_COOKIE } from "@/lib/v2/workspace-mode";
import { AppShell } from "./app-shell";
import { Skeleton } from "./skeleton";

export async function V2ShellLayout({
  children,
  showNav = true,
  scopeOverride,
  noteOverride,
}: {
  children: ReactNode;
  showNav?: boolean;
  scopeOverride?: string;
  noteOverride?: string | null;
}) {
  const jar = await cookies();
  const workspaceMode = displayMode(jar.get(WORKSPACE_MODE_COOKIE)?.value);
  const { actor, mode, repo } = await getContext();
  const membership = actor?.memberships[0];
  const tenant = membership ? await repo.getTenant(membership.tenantId) : null;
  const workspaceName = tenant?.name ?? "Hearthline Instruments";
  const displayName = actor?.email ?? (membership ? `${workspaceName} · ${roleLabel(membership.role)}` : "Hearthline demo");
  const scopeNote =
    noteOverride !== undefined
      ? noteOverride
      : mode === "memory"
        ? "Demo session. Approved units last until this process restarts. No model is called."
        : scopeOverride ?? null;

  const waiting = selectWaitingOnYou();
  const proposed = deskSnapshot().proposals.filter((proposal) => proposal.status === "proposed").length;
  const candidates = Math.max(sampleTriageCandidates().length, captureQueue().length);
  const reviews = proposed;
  // Resolved history storage is flag F2 — screen-only fixture count for now.
  const resolved = sampleResolvedCount();
  const triageCount = candidates + reviews;

  return (
    <Suspense fallback={<Skeleton rows={8} />}>
      <AppShell
        showNav={showNav}
        signedIn={Boolean(actor)}
        workspaceName={workspaceName}
        workspaceMode={workspaceMode}
        scopeNote={scopeNote}
        standardLabel={STANDARD_LABEL}
        syncLabel={STANDARD_SYNC_LABEL}
        counts={{
          tasks: selectTasksNavCount(),
          triage: triageCount,
          candidates,
          reviews,
          resolved,
        }}
        waitingCount={waiting.total}
        waitingItems={waiting.items}
        initials={initialsFor(displayName)}
        displayName={displayName}
      >
        {children}
      </AppShell>
    </Suspense>
  );
}

function initialsFor(name: string): string {
  const parts = name
    .replace(/@.*/, "")
    .split(/[\s·.]+/)
    .filter(Boolean);
  if (parts.length >= 2) return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase();
  return (parts[0]?.slice(0, 2) ?? "HL").toUpperCase();
}
