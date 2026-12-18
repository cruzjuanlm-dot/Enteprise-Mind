import { ErrorState, PageHeader } from "@/components/v2";
import { entityNames, listUnits, readUnit } from "@/lib/catalog";
import type { UnitIndexEntry } from "@/lib/unit-index";
import {
  normalizeStatus,
  suggestUnitsForMissing,
  unitDisplayId,
  unitOwnerLabel,
} from "@/lib/v2/context-units";
import { UnitMissingState, UnitNoAccessState } from "./not-found";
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
  searchParams: Promise<{ error?: string; demo?: string; access?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;

  if (query.error === "1") {
    return (
      <main>
        <PageHeader title="Knowledge unit" />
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
        <PageHeader title="Knowledge unit" />
        <ErrorState title="Unit could not be loaded" retryHref={`/knowledge-units/${encodeURIComponent(id)}`}>
          <p>{error instanceof Error ? error.message : "Unknown error"}</p>
        </ErrorState>
      </main>
    );
  }

  const entry = units.find((item) => item.id === id);
  if (!entry) {
    const suggestions = suggestUnitsForMissing(id, units).map((unit) => ({
      id: unit.id,
      title: unit.title,
      status: normalizeStatus(unit.status),
      displayId: unitDisplayId(unit.id),
    }));
    return <UnitMissingState unitId={unitDisplayId(id)} suggestions={suggestions} />;
  }

  // Screen-only no-access (v4-21). Until authz can return a distinct private signal
  // without collapsing to 404, `?demo=no-access` / `?access=denied` shows the UI.
  if (query.demo === "no-access" || query.access === "denied") {
    return <UnitNoAccessState unitId={unitDisplayId(entry.id)} />;
  }

  try {
    const { body } = await readUnit(entry);
    const names = entityNames();
    const model = buildDetailModel(entry, body, units, names);
    return <UnitDetailView model={model} />;
  } catch (error) {
    return (
      <main>
        <PageHeader title="Knowledge unit" />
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
  const whenLabel = entry.meetingDate
    ? new Date(`${entry.meetingDate}T12:00:00Z`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      })
    : null;
  if (entry.meetingDate && whenLabel) {
    history.push({
      id: entry.sourceId.slice(0, 7) || "frontmatter",
      label: `heard this in ${entry.meeting ?? "meeting"}`,
      actor: "Flux",
      when: whenLabel,
    });
    history.push({
      id: `${entry.id}-status`,
      label: `set status to ${normalizeStatus(entry.status)}`,
      actor: unitOwnerLabel(entry, names),
      when: whenLabel,
    });
  }
  if (entry.supersedes) {
    history.push({
      id: "supersedes",
      label: `records supersession of ${entry.supersedes}`,
      actor: unitOwnerLabel(entry, names),
      when: whenLabel ?? "undated",
    });
  }

  return {
    entry,
    body,
    projectLabel: names.get(entry.project) ?? entry.project.replace(/^project\./, ""),
    ownerLabel: unitOwnerLabel(entry, names),
    related,
    history,
    historyNote:
      "Derived from unit frontmatter (meeting_date, status, supersedes). Git history of this file is the authoritative version log — a commit feed needs owner approval to wire.",
  };
}
