import { EmptyState, PageHeader } from "@/components/v2";
import { IconSettings } from "@/components/v2/icons";

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Workspace preferences arrive in a later Flux v4 slice." />
      <EmptyState title="Settings arrive next" icon={<IconSettings />}>
        <p>General, Approvals, and Privacy land in chunk 7. The sidebar link is live so navigation does not 404.</p>
      </EmptyState>
    </>
  );
}
