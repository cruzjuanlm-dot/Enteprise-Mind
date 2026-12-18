import Link from "next/link";
import { Button, EmptyState, ErrorState, PageHeader } from "@/components/v2";
import { entityNames, listUnits } from "@/lib/catalog";
import {
  filterUnits,
  groupUnitsByStatus,
  parseUnitListFilters,
  projectOptions,
  UNIT_TYPE_TABS,
  unitFilterHref,
} from "@/lib/v2/context-units";
import "./knowledge-units-v4.css";
import { UnitsFilters } from "./units-filters";
import { UnitsList } from "./units-list";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Knowledge units · Flux",
  description: "Governed Hearthline knowledge units with type, status, domain, and project filters.",
};

function PlusIcon() {
  return (
    <svg className="v2-ic" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M8 3v10M3 8h10" strokeLinecap="round" />
    </svg>
  );
}

export default async function KnowledgeUnitsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  if (params.error === "1" || params.error === "true" || params.demo === "error") {
    return (
      <main>
        <PageHeader title="Knowledge units" actions={headerActions()} />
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
    const groups = groupUnitsByStatus(filtered, names);

    const tabs = UNIT_TYPE_TABS.map((tab) => ({
      id: tab.id,
      label: tab.label,
      href: unitFilterHref("/knowledge-units", filters, { type: tab.type }),
      active: tab.type
        ? (filters.type ?? "").toUpperCase() === tab.type
        : !filters.type,
    }));

    const viewBar = (
      <>
        <span className="ku-vb-sp" />
        <UnitsFilters filters={filters} projects={projects} />
      </>
    );

    if (params.demo === "empty" || units.length === 0) {
      return (
        <main>
          <PageHeader title="Knowledge units" actions={headerActions()} tabs={tabs} viewBar={viewBar} />
          <EmptyState title="No knowledge units in this working tree">
            <p>
              Units live under `projects/&#123;id&#125;/units/` in the knowledge repository. When that tree is empty or unset,
              this list stays empty.
            </p>
          </EmptyState>
        </main>
      );
    }

    return (
      <main>
        <PageHeader title="Knowledge units" actions={headerActions()} tabs={tabs} viewBar={viewBar} />
        {filtered.length === 0 ? (
          <EmptyState title="No units match these filters" action={<Button href="/knowledge-units">Reset filters</Button>}>
            <p>
              Try clearing a type, status, domain, or project filter.{" "}
              <Link href="/knowledge-units">Show all units</Link>
            </p>
          </EmptyState>
        ) : (
          <UnitsList groups={groups} />
        )}
      </main>
    );
  } catch (error) {
    return (
      <main>
        <PageHeader title="Knowledge units" actions={headerActions()} />
        <ErrorState title="Knowledge units could not be loaded" retryHref="/knowledge-units">
          <p>{error instanceof Error ? error.message : "Unknown error"}</p>
        </ErrorState>
      </main>
    );
  }
}

function headerActions() {
  return (
    <Button variant="secondary" disabled>
      <PlusIcon />
      New unit
    </Button>
  );
}
