import { cookies } from "next/headers";
import { getContext } from "@/lib/session";
import { displayMode, WORKSPACE_MODE_COOKIE } from "@/lib/v2/workspace-mode";
import { SettingsSections } from "./settings-sections";
import { SettingsShell } from "./settings-shell";

export const dynamic = "force-dynamic";

export const metadata = { title: "Settings · Flux" };

export default async function SettingsPage() {
  const jar = await cookies();
  const workspaceMode = displayMode(jar.get(WORKSPACE_MODE_COOKIE)?.value);
  const { actor, repo } = await getContext();
  const membership = actor?.memberships[0];
  const tenant = membership ? await repo.getTenant(membership.tenantId) : null;
  const workspaceName = tenant?.name ?? "Hearthline Instruments";
  const includeAdmin = Boolean(actor);

  return (
    <SettingsShell includeAdmin={includeAdmin}>
      <SettingsSections workspaceName={workspaceName} workspaceMode={workspaceMode} />
    </SettingsShell>
  );
}
