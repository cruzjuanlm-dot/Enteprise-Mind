import { connection } from "next/server";
import { ErrorState, PageHeader } from "@/components/v2";
import { loadEntities } from "@/lib/entity-read";
import { isPublicSupabaseConfigured } from "@/lib/env";
import {
  buildOntologyGraph,
  buildOntologyTypeRows,
  proposedOntologyChanges,
} from "@/lib/v2/ontology-view";
import { OntologyBrowser, type OntologyViewMode } from "./ontology-browser";
import { ApplyChangesButton } from "./suggested-changes";
import "./ontology-v4.css";

export const metadata = {
  title: "Ontology · Flux",
  description: "Official names for systems, roles, and people every unit must resolve to.",
};

function parseView(value: string | undefined): OntologyViewMode | "suggested" {
  if (value === "list") return "list";
  if (value === "suggested") return "suggested";
  return "graph";
}

export default async function OntologyPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; error?: string; view?: string }>;
}) {
  const params = await searchParams;
  if (params.error === "1") {
    return (
      <main>
        <PageHeader
          title="Ontology"
          description="The entities, people and terms every unit must resolve to. Changes are previewed here before they become a draft PR."
        />
        <ErrorState title="Ontology could not be loaded" retryHref="/ontology">
          <p>The official-name read failed. Retry, or check that the seed under ontology/ is present.</p>
        </ErrorState>
      </main>
    );
  }

  try {
    if (isPublicSupabaseConfigured()) await connection();
    const data = await loadEntities();
    const proposals = proposedOntologyChanges(data.entities);
    const typeRows = buildOntologyTypeRows(data.entities);
    const graph = buildOntologyGraph(data.entities, data.relationships);
    const view = parseView(params.view);

    const tabs = [
      { id: "graph", label: "Graph", href: "/ontology", active: view === "graph" },
      { id: "list", label: "List", href: "/ontology?view=list", active: view === "list" },
      {
        id: "suggested",
        label: "Suggested",
        href: "/ontology?view=suggested",
        count: proposals.length,
        active: view === "suggested",
      },
    ];

    return (
      <main className="onto-page">
        <PageHeader
          title="Ontology"
          actions={proposals.length > 0 ? <ApplyChangesButton count={proposals.length} /> : undefined}
          tabs={tabs}
        />
        {data.note ? <p className="v2-notice">{data.note}</p> : null}
        <OntologyBrowser
          graph={graph}
          proposals={proposals}
          typeRows={typeRows}
          view={view === "suggested" ? "graph" : view}
          mode={view}
        />
      </main>
    );
  } catch (error) {
    return (
      <main>
        <PageHeader title="Ontology" description="Official names for systems, roles, and people." />
        <ErrorState title="Ontology could not be loaded" retryHref="/ontology">
          <p>{error instanceof Error ? error.message : "Unknown error"}</p>
        </ErrorState>
      </main>
    );
  }
}
