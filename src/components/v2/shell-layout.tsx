import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { deskSnapshot } from "@/lib/desk/store";
import { captureQueue } from "@/lib/hearthline-fixtures";
import { roleLabel } from "@/lib/present";
import { getContext } from "@/lib/session";
import { selectTasksNavCount } from "@/lib/v2/select-work";
import { selectWaitingOnYou } from "@/lib/v2/waiting-on-you";
import { displayMode, WORKSPACE_MODE_COOKIE } from "@/lib/v2/workspace-mode";
import { AppShell } from "./app-shell";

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
  const triageCount = proposed + captureQueue().length;

  return (
    <AppShell
      showNav={showNav}
      signedIn={Boolean(actor)}
      workspaceName={workspaceName}
      workspaceMode={workspaceMode}
      scopeNote={scopeNote}
      counts={{ tasks: selectTasksNavCount(), triage: triageCount }}
      waitingCount={waiting.total}
      waitingItems={waiting.items}
      initials={initialsFor(displayName)}
      displayName={displayName}
    >
      {children}
    </AppShell>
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
