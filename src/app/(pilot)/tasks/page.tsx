import { EmptyState, PageHeader } from "@/components/v2";

export const metadata = { title: "Tasks · Flux" };

export default function TasksPage() {
  return (
    <main>
      <PageHeader title="Tasks" description="Assigned work across Hearthline projects. Not counted in Waiting on you." />
      <EmptyState title="No tasks view yet">
        <p>Task boards arrive in a later phase. This route exists so the Work nav never 404s.</p>
      </EmptyState>
    </main>
  );
}
