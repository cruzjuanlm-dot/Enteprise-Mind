import { EmptyState, PageHeader } from "@/components/v2";

export const metadata = { title: "Register · Flux" };

export default function RegisterPage() {
  return (
    <main>
      <PageHeader
        title="Register"
        description="Systems of record for the Hearthline workspace. Ontology covers people and types; Register covers systems."
      />
      <EmptyState title="Register is a placeholder">
        <p>Systems of record will land here. Until then, entity rows remain under Ontology.</p>
      </EmptyState>
    </main>
  );
}
