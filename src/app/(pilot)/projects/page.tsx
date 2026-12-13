import { Button, EmptyState, PageHeader } from "@/components/v2";

export const metadata = { title: "Projects · Flux" };

export default function ProjectsPage() {
  return (
    <main>
      <PageHeader
        title="Projects"
        description="Hearthline / Kilnwatch workspace projects. Full list and board views land in a later phase."
      />
      <EmptyState title="Projects list coming next" action={<Button href="/overview">Open legacy overview</Button>}>
        <p>
          This is the v2 Projects landing. Other agents will build the table and board on this shell. The previous
          overview metrics stay available under Overview for now.
        </p>
      </EmptyState>
    </main>
  );
}
