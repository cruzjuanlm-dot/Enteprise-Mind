import Link from "next/link";
import {
  Card,
  EmptyState,
  ErrorState,
  PageHeader,
  StatusPill,
  Table,
  TableBody,
  TableHead,
  TableRow,
} from "@/components/v2";
import { entityNames, listUnits } from "@/lib/catalog";
import {
  filterUnits,
  normalizeStatus,
  parseUnitListFilters,
  projectOptions,
  typeCodeLabel,
} from "@/lib/v2/context-units";
import { UnitsFilters } from "./units-filters";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Knowledge units · Flux",
  description: "Governed Hearthline knowledge units with type, status, domain, and project filters.",
};

export default async function KnowledgeUnitsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  if (params.error === "1" || params.error === "true") {
    return (
      <main>
        <PageHeader title="Knowledge units" description="Governed files under each project." />
        <ErrorState title="Knowledge units could not be loaded" retryHref="/knowledge-units">
          <p>The catalog read failed. Retry once the knowledge working tree is available.</p>
        </ErrorState>
      </main>
    );
  }

  try {
    const names = entityNames();
    const units = await listUnits();
    const filters = parseUnitListFilters(params);
    const filtered = filterUnits(units, filters);
    const projects = projectOptions(units);

    return (
      <main>
        <PageHeader
          title="Knowledge units"
          description="Governed files stay under the project that wrote them. Filters use URL search params so a view is shareable."
        />
        <UnitsFilters filters={filters} projects={projects} />
        {units.length === 0 ? (
          <EmptyState title="No knowledge units in this working tree">
            <p>
              Units live under `projects/&#123;id&#125;/units/` in the knowledge repository. When that tree is empty or unset,
              this list stays empty.
            </p>
          </EmptyState>
        ) : filtered.length === 0 ? (
          <EmptyState title="No units match these filters">
            <p>
              Try clearing a type, status, domain, or project chip.{" "}
              <Link href="/knowledge-units">Reset filters</Link>
            </p>
          </EmptyState>
        ) : (
          <Card>
            <Table>
              <TableHead>
                <tr>
                  <th scope="col">Type</th>
                  <th scope="col">Id</th>
                  <th scope="col">Title</th>
                  <th scope="col">Status</th>
                  <th scope="col">Domain</th>
                  <th scope="col">Project</th>
                  <th scope="col">Owner</th>
                </tr>
              </TableHead>
              <TableBody>
                {filtered.map((unit) => (
                  <TableRow key={unit.id}>
                    <td>
                      <span className={`v2-ty ${String(unit.type) === "DES" ? "v2-ty-des" : ""}`}>{unit.type}</span>
                    </td>
                    <td>
                      <Link href={`/knowledge-units/${encodeURIComponent(unit.id)}`} className="v2-id">
                        {unit.id}
                      </Link>
                    </td>
                    <td>
                      <Link href={`/knowledge-units/${encodeURIComponent(unit.id)}`} className="v2-ink" style={{ fontWeight: 500, textDecoration: "none" }}>
                        {unit.title}
                      </Link>
                      <div className="v2-muted" style={{ fontSize: 12, marginTop: 2 }}>
                        {typeCodeLabel(unit.type)}
                      </div>
                    </td>
                    <td>
                      <StatusPill status={normalizeStatus(unit.status)} />
                    </td>
                    <td>{unit.domain ?? "—"}</td>
                    <td>{names.get(unit.project) ?? unit.project.replace(/^project\./, "")}</td>
                    <td>{names.get(unit.owner) ?? unit.owner}</td>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}
      </main>
    );
  } catch (error) {
    return (
      <main>
        <PageHeader title="Knowledge units" description="Governed files under each project." />
        <ErrorState title="Knowledge units could not be loaded" retryHref="/knowledge-units">
          <p>{error instanceof Error ? error.message : "Unknown error"}</p>
        </ErrorState>
      </main>
    );
  }
}
