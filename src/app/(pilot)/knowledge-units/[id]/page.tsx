import { notFound } from "next/navigation";
import { ErrorState, PageHeader } from "@/components/v2";
import { entityNames, listUnits, readUnit } from "@/lib/catalog";
import type { UnitIndexEntry } from "@/lib/unit-index";
import { normalizeStatus } from "@/lib/v2/context-units";
import { UnitDetailView, type UnitDetailModel } from "./unit-detail";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const unit = (await listUnits()).find((item) => item.id === id);
    return { title: unit ? `${unit.title} · Flux` : "Unit · Flux" };
  } catch {
    return { title: "Unit · Flux" };
  }
}

export default async function KnowledgeUnitDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;

  if (query.error === "1") {
    return (
      <main>
        <PageHeader title="Knowledge unit" description="A single governed file." />
        <ErrorState title="Unit could not be loaded" retryHref={`/knowledge-units/${encodeURIComponent(id)}`}>
          <p>Retry once the knowledge working tree is available.</p>
        </ErrorState>
      </main>
    );
  }

  let units: UnitIndexEntry[];
  try {
    units = await listUnits();
  } catch (error) {
    return (
      <main>
        <PageHeader title="Knowledge unit" description="A single governed file." />
        <ErrorState title="Unit could not be loaded" retryHref={`/knowledge-units/${encodeURIComponent(id)}`}>
          <p>{error instanceof Error ? error.message : "Unknown error"}</p>
        </ErrorState>
      </main>
    );
  }

  const entry = units.find((item) => item.id === id);
  if (!entry) notFound();

  try {
    const { body } = await readUnit(entry);
    const names = entityNames();
    const model = buildDetailModel(entry, body, units, names);
    return <UnitDetailView model={model} />;
  } catch (error) {
    return (
      <main>
        <PageHeader title="Knowledge unit" description="A single governed file." />
        <ErrorState title="Unit could not be loaded" retryHref={`/knowledge-units/${encodeURIComponent(id)}`}>
          <p>{error instanceof Error ? error.message : "Unknown error"}</p>
        </ErrorState>
      </main>
    );
  }
}

function buildDetailModel(
  entry: UnitIndexEntry,
  body: string,
  units: UnitIndexEntry[],
  names: Map<string, string>,
): UnitDetailModel {
  const systems = new Set(entry.systemsTouched.length > 0 ? entry.systemsTouched : entry.entities);
  const related = units
    .filter((unit) => unit.id !== entry.id)
    .flatMap((unit) => {
      const rows: UnitDetailModel["related"] = [];
      if (entry.supersedes === unit.id) {
        rows.push({ relation: "supersedes", unit });
      }
      if (unit.supersedes === entry.id) {
        rows.push({ relation: "superseded by", unit });
      }
      const otherSystems = unit.systemsTouched.length > 0 ? unit.systemsTouched : unit.entities;
      if (otherSystems.some((systemId) => systems.has(systemId))) {
        rows.push({ relation: "shares system", unit });
      }
      return rows;
    })
    .filter(
      (row, index, all) =>
        all.findIndex((item) => item.unit.id === row.unit.id && item.relation === row.relation) === index,
    )
    .slice(0, 8);

  const history: UnitDetailModel["history"] = [];
  if (entry.meetingDate) {
    history.push({
      id: entry.sourceId.slice(0, 7) || "frontmatter",
      label: `${normalizeStatus(entry.status)} from ${entry.meeting ?? "meeting"}`,
      actor: names.get(entry.owner) ?? entry.owner,
      when: entry.meetingDate,
    });
  }
  if (entry.supersedes) {
    history.push({
      id: "supersedes",
      label: `Records supersession of ${entry.supersedes}`,
      actor: names.get(entry.owner) ?? entry.owner,
      when: entry.meetingDate ?? "undated",
    });
  }

  return {
    entry,
    body,
    projectLabel: names.get(entry.project) ?? entry.project.replace(/^project\./, ""),
    ownerLabel: names.get(entry.owner) ?? entry.owner,
    related,
    history,
    historyNote:
      "Derived from unit frontmatter (meeting_date, status, supersedes). Git history of this file is the authoritative version log — a commit feed needs owner approval to wire.",
  };
}
