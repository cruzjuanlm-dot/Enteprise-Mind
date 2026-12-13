import { EmptyState, PageHeader } from "@/components/v2";

export const metadata = { title: "Change log · Flux" };

export default function ChangeLogPage() {
  return (
    <main>
      <PageHeader title="Change log" description="Governed edits across the Hearthline knowledge base." />
      <EmptyState title="Change log placeholder">
        <p>Ledger and change-log files stay in the knowledge repository. This page will surface them later.</p>
      </EmptyState>
    </main>
  );
}
