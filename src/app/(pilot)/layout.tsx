import { Suspense } from "react";
import { AppFrame } from "@/components/app-frame";
import { LoadingRecords } from "@/components/loading-records";
import { PendingNavigation } from "@/components/pending-navigation";
import { listUnits } from "@/lib/catalog";
import { deskSnapshot } from "@/lib/desk/store";
import { captureQueue } from "@/lib/hearthline-fixtures";
import { roleLabel } from "@/lib/present";
import { getContext } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function PilotLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { actor, mode, repo } = await getContext();
  const membership = actor?.memberships[0];
  const tenant = membership ? await repo.getTenant(membership.tenantId) : null;
  const scope = tenant && membership ? `${tenant.name} · ${roleLabel(membership.role)}` : "Hearthline Instruments · Demo";
  const note =
    mode === "memory"
      ? "Demo session. Approved units last until this process restarts. No model is called."
      : null;

  const proposed = deskSnapshot().proposals.filter((proposal) => proposal.status === "proposed").length;
  const units = await listUnits();
  return (
    <AppFrame
      showNav
      signedIn={Boolean(actor)}
      scope={scope}
      note={note}
      envLabel={mode === "memory" ? "flux_db · Git" : "supabase · Git"}
      counts={{ "/catalog": units.length, "/review": proposed, "/meetings": captureQueue().length }}
    >
      <Suspense fallback={<LoadingRecords />}>
        <PendingNavigation>{children}</PendingNavigation>
      </Suspense>
    </AppFrame>
  );
}
