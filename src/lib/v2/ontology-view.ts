import { DOMAINS } from "@/lib/frontmatter";
import type { OntologyDeclaration, SeedEntity, SeedRelationship } from "@/lib/ontology";
import { ENTITY_LABEL, type EntityType } from "@/lib/ontology";

export type OntologyGroupId = "people" | "systems" | "language" | "work" | "schema";

export type OntologyNavItem = {
  id: string;
  group: OntologyGroupId;
  label: string;
  color: string;
  count: number;
  entityTypes: EntityType[];
  kind: "entities" | "domains" | "schema";
};

export type OntologyProposal = {
  id: string;
  kind: "Add entity" | "Update entity";
  title: string;
  summary: string;
  entityId: string;
  entityType: EntityType;
  color: string;
};

export type GraphNode = {
  id: string;
  label: string;
  type: string;
  color: string;
  fill: string;
  proposed: boolean;
  x: number;
  y: number;
};

export type GraphEdge = {
  id: string;
  from: string;
  to: string;
  label: string;
  dashed: boolean;
};

const TYPE_COLOR: Partial<Record<EntityType, string>> = {
  person_role: "#475569",
  system: "#1B3B6F",
  environment: "#334155",
  data_source: "#0F766E",
  table_schema: "#0F766E",
  integration: "#1B3B6F",
  workflow: "#7A4B00",
  project: "#8A5A12",
  requirement: "#9A3412",
  use_case: "#9A3412",
  test_case: "#475569",
  milestone: "#8A5A12",
  decision: "#1B3B6F",
  action_item: "#475569",
};

const TYPE_FILL: Partial<Record<EntityType, string>> = {
  person_role: "#EEF1F5",
  system: "#EAF0F8",
  environment: "#EEF1F5",
  data_source: "#E6F4F2",
  table_schema: "#E6F4F2",
  integration: "#EAF0F8",
  workflow: "#FFF4D6",
  project: "#FBF3E4",
  requirement: "#FFEDE3",
  use_case: "#FFEDE3",
  test_case: "#EEF1F5",
  milestone: "#FBF3E4",
  decision: "#EAF0F8",
  action_item: "#EEF1F5",
};

const PEOPLE: EntityType[] = ["person_role", "action_item"];
const SYSTEMS: EntityType[] = ["system", "environment", "data_source", "table_schema", "integration"];
const WORK: EntityType[] = ["project", "requirement", "use_case", "test_case", "milestone", "decision", "workflow"];

export function entityTypeColor(type: string): string {
  return TYPE_COLOR[type as EntityType] ?? "#475569";
}

export function entityTypeFill(type: string): string {
  return TYPE_FILL[type as EntityType] ?? "#EEF1F5";
}

export function buildOntologyNav(
  entities: SeedEntity[],
  declarations: OntologyDeclaration[],
  relationshipTypeCount: number,
): OntologyNavItem[] {
  const byType = countByType(entities);
  const items: OntologyNavItem[] = [
    {
      id: "person_role",
      group: "people",
      label: "Roles (owners)",
      color: entityTypeColor("person_role"),
      count: byType.get("person_role") ?? 0,
      entityTypes: ["person_role"],
      kind: "entities",
    },
    {
      id: "action_item",
      group: "people",
      label: "Action items",
      color: entityTypeColor("action_item"),
      count: byType.get("action_item") ?? 0,
      entityTypes: ["action_item"],
      kind: "entities",
    },
    ...SYSTEMS.map((type) => ({
      id: type,
      group: "systems" as const,
      label: ENTITY_LABEL[type],
      color: entityTypeColor(type),
      count: byType.get(type) ?? 0,
      entityTypes: [type],
      kind: "entities" as const,
    })),
    {
      id: "domains",
      group: "language",
      label: "Value-flow domains",
      color: "#9A3412",
      count: DOMAINS.length,
      entityTypes: [],
      kind: "domains",
    },
    ...WORK.map((type) => ({
      id: type,
      group: "work" as const,
      label: ENTITY_LABEL[type],
      color: entityTypeColor(type),
      count: byType.get(type) ?? 0,
      entityTypes: [type],
      kind: "entities" as const,
    })),
    {
      id: "relationship-types",
      group: "schema",
      label: "Relationship types",
      color: "#475569",
      count: relationshipTypeCount,
      entityTypes: [],
      kind: "schema",
    },
    {
      id: "relationships-yaml",
      group: "schema",
      label: "relationships.yaml",
      color: "#475569",
      count: declarations.length,
      entityTypes: [],
      kind: "schema",
    },
  ];
  return items;
}

export function groupLabel(group: OntologyGroupId): string {
  switch (group) {
    case "people":
      return "People";
    case "systems":
      return "Systems & data";
    case "language":
      return "Language";
    case "work":
      return "Work entities";
    case "schema":
      return "Schema";
  }
}

export function selectNavItem(items: OntologyNavItem[], selectedId: string | null | undefined): OntologyNavItem {
  return items.find((item) => item.id === selectedId) ?? items.find((item) => item.id === "system") ?? items[0]!;
}

export function entitiesForNav(entities: SeedEntity[], item: OntologyNavItem): SeedEntity[] {
  if (item.kind !== "entities") return [];
  return entities.filter((entity) => item.entityTypes.includes(entity.type)).sort((a, b) => a.name.localeCompare(b.name));
}

/** Proposed ontology changes derived from seed/status — no write path in this PR. */
export function proposedOntologyChanges(entities: SeedEntity[]): OntologyProposal[] {
  return entities
    .filter((entity) => String(entity.status ?? entity.state ?? "").toLowerCase() === "proposed")
    .map((entity) => ({
      id: `proposal-${entity.id}`,
      kind: "Add entity" as const,
      title: `New ${ENTITY_LABEL[entity.type].toLowerCase()} \`${shortId(entity.id)}\``,
      summary: entity.summary || `${ENTITY_LABEL[entity.type]} waiting for steward confirmation.`,
      entityId: entity.id,
      entityType: entity.type,
      color: entityTypeColor(entity.type),
    }));
}

export function proposalOrderLabel(index: number, kind: OntologyProposal["kind"]): string {
  return `${index + 1} · ${kind}`;
}

export function buildGraphPreview(
  entities: SeedEntity[],
  relationships: SeedRelationship[],
  focusTypes: EntityType[],
  proposedIds: Set<string>,
): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const focus =
    focusTypes.length > 0
      ? entities.filter((entity) => focusTypes.includes(entity.type))
      : entities.filter((entity) => PEOPLE.includes(entity.type) || SYSTEMS.includes(entity.type));

  const focusIds = new Set(focus.map((entity) => entity.id));
  const relatedIds = new Set(focusIds);
  for (const rel of relationships) {
    if (focusIds.has(rel.from) || focusIds.has(rel.to)) {
      relatedIds.add(rel.from);
      relatedIds.add(rel.to);
    }
  }

  // Prefer a compact neighborhood: focus + direct neighbors, capped for the SVG.
  const neighborhood = entities.filter((entity) => relatedIds.has(entity.id));
  const preferred = [
    ...neighborhood.filter((entity) => proposedIds.has(entity.id)),
    ...neighborhood.filter((entity) => SYSTEMS.includes(entity.type)),
    ...neighborhood.filter((entity) => PEOPLE.includes(entity.type)),
    ...neighborhood,
  ];
  const picked: SeedEntity[] = [];
  const seen = new Set<string>();
  for (const entity of preferred) {
    if (seen.has(entity.id)) continue;
    seen.add(entity.id);
    picked.push(entity);
    if (picked.length >= 7) break;
  }

  if (picked.length === 0) {
    return { nodes: [], edges: [] };
  }

  const layout = radialLayout(picked.length);
  const nodes: GraphNode[] = picked.map((entity, index) => ({
    id: entity.id,
    label: shortId(entity.id),
    type: entity.type,
    color: entityTypeColor(entity.type),
    fill: entityTypeFill(entity.type),
    proposed: proposedIds.has(entity.id) || String(entity.status ?? "").toLowerCase() === "proposed",
    x: layout[index]!.x,
    y: layout[index]!.y,
  }));

  const nodeIds = new Set(nodes.map((node) => node.id));
  const edges: GraphEdge[] = relationships
    .filter((rel) => nodeIds.has(rel.from) && nodeIds.has(rel.to))
    .slice(0, 8)
    .map((rel) => ({
      id: rel.id,
      from: rel.from,
      to: rel.to,
      label: rel.type.toUpperCase(),
      dashed: proposedIds.has(rel.from) || proposedIds.has(rel.to),
    }));

  return { nodes, edges };
}

export function shortId(id: string): string {
  const parts = id.split(".");
  return parts[parts.length - 1] ?? id;
}

function countByType(entities: SeedEntity[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const entity of entities) {
    map.set(entity.type, (map.get(entity.type) ?? 0) + 1);
  }
  return map;
}

function radialLayout(count: number): { x: number; y: number }[] {
  if (count === 0) return [];
  if (count === 1) return [{ x: 245, y: 280 }];
  const cx = 245;
  const cy = 290;
  const radius = count <= 4 ? 150 : 180;
  return Array.from({ length: count }, (_, index) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
    return {
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    };
  });
}
