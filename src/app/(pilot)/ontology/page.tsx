import { connection } from "next/server";
import { Button, ErrorState, PageHeader } from "@/components/v2";
import { loadEntities } from "@/lib/entity-read";
import { isPublicSupabaseConfigured } from "@/lib/env";
import { loadDeclarations } from "@/lib/ontology";
import { OntologyBrowser } from "./ontology-browser";

export const metadata = {
  title: "Ontology · Flux",
  description: "Official names for systems, roles, and people every unit must resolve to.",
};

const RELATIONSHIP_TYPE_COUNT = 15;

export default async function OntologyPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; error?: string }>;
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
    const declarations = loadDeclarations();
    if (isPublicSupabaseConfigured()) await connection();
    const data = await loadEntities();

    return (
      <main>
        <PageHeader
          title="Ontology"
          description="The entities, people and terms every unit must resolve to. Changes are previewed here before they become a draft PR."
          actions={
            <Button href="#relationships-yaml" variant="secondary">
              <svg className="v2-ic" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              </svg>
              relationships.yaml
            </Button>
          }
        />
        {data.note ? <p className="v2-notice">{data.note}</p> : null}
        <OntologyBrowser
          entities={data.entities}
          relationships={data.relationships}
          declarations={declarations}
          selectedId={params.type ?? null}
          relationshipTypeCount={RELATIONSHIP_TYPE_COUNT}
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
