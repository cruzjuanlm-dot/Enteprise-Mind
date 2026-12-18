import type { SeedEntity } from "@/lib/ontology";
import type { UnitIndexEntry } from "@/lib/unit-index";
import { normalizeStatus } from "./context-units";

export type ConnectionState = "connected" | "not_connected";

export type RegisterRow = {
  systemId: string;
  name: string;
  summary: string;
  /** Short “Used for” line shown in the Register list. */
  usedFor: string;
  status: string;
  owners: string[];
  /** Primary owner label for the list column. */
  owner: string;
  unitCount: number;
  openCount: number;
  openUnitIds: string[];
  /** Fixture connection state (flag F5) — never persisted. */
  connection: ConnectionState;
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
      const status = String(entity?.status ?? (linked.length ? "in use" : "unknown"));
      const summary =
        entity?.summary ?? "Touched by units; not yet listed as an official ontology system.";
      return {
        systemId,
        name: entity?.name ?? names.get(systemId) ?? systemId,
        summary,
        usedFor: usedForFromSummary(summary),
        status,
        owners,
        owner: owners[0] ?? "—",
        unitCount: linked.length,
        openCount: openUnits.length,
        openUnitIds: openUnits.map((unit) => unit.id),
        connection: connectionFromStatus(status),
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name));
}

/** Fixture connection: proposed / unknown → not connected; otherwise connected (flag F5). */
export function connectionFromStatus(status: string): ConnectionState {
  const value = status.trim().toLowerCase();
  if (value === "proposed" || value === "unknown" || value === "inactive") return "not_connected";
  return "connected";
}

export function usedForFromSummary(summary: string): string {
  const trimmed = summary.trim();
  if (!trimmed) return "—";
  const sentence = trimmed.split(/(?<=\.)\s+/)[0] ?? trimmed;
  if (sentence.length <= 64) return sentence.replace(/\.$/, "");
  return `${sentence.slice(0, 61).trimEnd()}…`;
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}
