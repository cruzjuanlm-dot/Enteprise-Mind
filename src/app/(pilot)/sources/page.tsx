import { EmptyState, PageHeader } from "@/components/v2";

export const metadata = { title: "Sources · Flux" };

export default function SourcesPage() {
  return (
    <main>
      <PageHeader title="Sources" description="Transcripts and upstream evidence for capture jobs." />
      <EmptyState title="No sources browser yet">
        <p>Capture still accepts transcripts under Capture. A dedicated sources index comes later.</p>
      </EmptyState>
    </main>
  );
}
