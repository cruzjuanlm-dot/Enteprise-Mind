import type { SeedEntity } from "@/lib/ontology";
import type { UnitIndexEntry } from "@/lib/unit-index";
import { normalizeStatus } from "./context-units";

export type RegisterRow = {
  systemId: string;
  name: string;
  summary: string;
  status: string;
  owners: string[];
  unitCount: number;
  openCount: number;
  openUnitIds: string[];
};

const OPEN_STATUSES = new Set(["Proposed", "Unresolved"]);

/**
 * Working view of systems of record: ontology systems plus the units that touch them.
 * Kept separate from Ontology (official names).
 */
export function buildRegisterRows(
  systems: SeedEntity[],
  units: UnitIndexEntry[],
  names: Map<string, string>,
): RegisterRow[] {
  const bySystem = new Map<string, UnitIndexEntry[]>();

  for (const unit of units) {
    const touched = unit.systemsTouched.length > 0 ? unit.systemsTouched : unit.entities;
    for (const systemId of touched) {
      if (!systemId.startsWith("system.")) continue;
      const list = bySystem.get(systemId) ?? [];
      list.push(unit);
      bySystem.set(systemId, list);
    }
  }

  const systemIds = new Set<string>([...systems.map((system) => system.id), ...bySystem.keys()]);

  return [...systemIds]
    .map((systemId) => {
      const entity = systems.find((system) => system.id === systemId);
      const linked = bySystem.get(systemId) ?? [];
      const owners = unique(
        linked.map((unit) => names.get(unit.owner) ?? unit.owner).filter(Boolean),
      );
      const openUnits = linked.filter((unit) => OPEN_STATUSES.has(normalizeStatus(unit.status)));
      return {
        systemId,
        name: entity?.name ?? names.get(systemId) ?? systemId,
        summary: entity?.summary ?? "Touched by units; not yet listed as an official ontology system.",
        status: String(entity?.status ?? (linked.length ? "in use" : "unknown")),
        owners,
        unitCount: linked.length,
        openCount: openUnits.length,
        openUnitIds: openUnits.map((unit) => unit.id),
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name));
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}
