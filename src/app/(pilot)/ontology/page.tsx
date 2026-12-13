import Link from "next/link";
import { connection } from "next/server";
import { EntityRegistry, type RegistryRow } from "@/components/entity-registry";
import { entityAttributes, loadEntities } from "@/lib/entity-read";
import { isPublicSupabaseConfigured } from "@/lib/env";
import { ENTITY_LABEL, loadDeclarations, loadSeedEntities, type EntityType } from "@/lib/ontology";

export const metadata = {
  title: "Ontology · Flux",
  description: "Hearthline entity rows from Supabase, or the committed seed when that read is unavailable. Includes people.",
};

export default async function EntitiesPage() {
  const declarations = loadDeclarations();
  if (isPublicSupabaseConfigured()) await connection();
  const data = await loadEntities();
  const names = new Map(loadSeedEntities().map((entity) => [entity.id, entity.name]));
  for (const entity of data.entities) names.set(entity.id, entity.name);

  const rows: RegistryRow[] = data.entities.map((entity) => ({
    id: entity.id,
    name: entity.name,
    type: entity.type,
    typeLabel: ENTITY_LABEL[entity.type as EntityType] ?? entity.type,
    summary: entity.summary,
    attributes: entityAttributes(entity),
  }));

  return (
    <main>
      <header className="page-heading">
        <div>
          <h2>Ontology</h2>
          <p>
            Git is the authority for knowledge units. Postgres holds entity rows, including people. Each type declares which one is the source of truth, and which way a later sync will copy. This page does not run that sync. Showing {data.source === "supabase" ? "Supabase" : "the committed seed"}.{" "}
            <Link href="/knowledge-units">Knowledge units</Link>
          </p>
        </div>
      </header>
      {data.note ? <p className="notice">{data.note}</p> : null}

      <section className="panel overflow-x-auto p-5">
        <h2 className="text-2xl">System of record</h2>
        <table className="mt-3 w-full border-collapse text-sm">
          <caption className="sr-only">Source of truth and mirror direction for each entity type</caption>
          <thead>
            <tr className="border-b border-[var(--line)]">
              <th className="py-2 pr-3 text-left font-medium" scope="col">
                Type
              </th>
              <th className="py-2 pr-3 text-left font-medium" scope="col">
                Source of truth
              </th>
              <th className="py-2 pr-3 text-left font-medium" scope="col">
                Later mirror
              </th>
              <th className="py-2 text-left font-medium" scope="col">
                What the mirror means
              </th>
            </tr>
          </thead>
          <tbody>
            {declarations.map((declaration) => (
              <tr key={declaration.type} className="border-b border-[var(--line)] align-top">
                <th className="py-2 pr-3 text-left font-medium" scope="row">
                  {declaration.title}
                </th>
                <td className="py-2 pr-3">{declaration.sourceOfTruth}</td>
                <td className="py-2 pr-3">{declaration.mirrorDirection}</td>
                <td className="py-2 text-[var(--muted)]">{declaration.mirrorNote}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <EntityRegistry rows={rows} />

      <section className="grid gap-3">
        <h2 className="text-3xl">Relationships</h2>
        <ul className="grid gap-2">
          {data.relationships.map((relationship) => (
            <li key={relationship.id} className="panel px-4 py-3 text-sm">
              <span className="text-[var(--muted)]">{relationship.type}</span>
              {" · "}
              <a href={`#${relationship.from}`}>{names.get(relationship.from) ?? relationship.from}</a>
              {" → "}
              <a href={`#${relationship.to}`}>{names.get(relationship.to) ?? relationship.to}</a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
