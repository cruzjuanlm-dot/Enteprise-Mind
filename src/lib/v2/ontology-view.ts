import { DOMAINS } from "@/lib/frontmatter";
import type { OntologyDeclaration, SeedEntity, SeedRelationship } from "@/lib/ontology";
import { ENTITY_LABEL, type EntityType } from "@/lib/ontology";
import { layoutGraph } from "./graph-layout";
import type {
  EntityColorKey,
  GraphEdge,
  GraphNode,
  OntologyGraphModel,
  OntologyProposal,
  OntologyTypeRow,
} from "./ontology-ui";

export type { EntityColorKey, GraphEdge, GraphNode, OntologyGraphModel, OntologyProposal, OntologyTypeRow };
export type { NodeCardModel } from "./ontology-ui";
export { entityColorVar, buildNodeCard } from "./ontology-ui";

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

const PEOPLE: EntityType[] = ["person_role", "action_item"];
const SYSTEMS: EntityType[] = ["system", "environment", "data_source", "table_schema", "integration"];
const WORK: EntityType[] = ["project", "requirement", "use_case", "test_case", "milestone", "decision", "workflow"];

const COLOR_HEX: Record<EntityColorKey, string> = {
  role: "#5e6ad2",
  team: "#0f8fa8",
  system: "#b7790f",
  data: "#2f8a4c",
  term: "#7d8189",
  unit: "#d64545",
};

const COLOR_FILL: Record<EntityColorKey, string> = {
  role: "rgba(94, 106, 210, 0.14)",
  team: "rgba(15, 143, 168, 0.14)",
  system: "rgba(183, 121, 15, 0.14)",
  data: "rgba(47, 138, 76, 0.14)",
  term: "rgba(125, 129, 137, 0.14)",
  unit: "rgba(214, 69, 69, 0.14)",
};

const GRAPH_WIDTH = 870;
const GRAPH_HEIGHT = 790;

export function entityColorKey(type: string): EntityColorKey {
  switch (type as EntityType) {
    case "person_role":
      return "role";
    case "project":
      return "team";
    case "system":
    case "environment":
    case "integration":
      return "system";
    case "data_source":
    case "table_schema":
      return "data";
    case "workflow":
    case "requirement":
    case "use_case":
    case "test_case":
    case "milestone":
    case "decision":
    case "action_item":
      return "unit";
    default:
      return "term";
  }
}

export function entityTypeColor(type: string): string {
  return COLOR_HEX[entityColorKey(type)];
}

export function entityTypeFill(type: string): string {
  return COLOR_FILL[entityColorKey(type)];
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
      color: entityTypeColor("term"),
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
      color: entityTypeColor("term"),
      count: relationshipTypeCount,
      entityTypes: [],
      kind: "schema",
    },
    {
      id: "relationships-yaml",
      group: "schema",
      label: "relationships.yaml",
      color: entityTypeColor("term"),
      count: declarations.length,
      entityTypes: [],
      kind: "schema",
    },
  ];
  return items;
}

/** Left-rail type rows for the v4 ontology screen (G3). */
export function buildOntologyTypeRows(entities: SeedEntity[]): OntologyTypeRow[] {
  const byType = countByType(entities);
  const sum = (types: EntityType[]) => types.reduce((n, type) => n + (byType.get(type) ?? 0), 0);
  return [
    {
      id: "roles",
      label: "Roles",
      colorKey: "role",
      count: sum(["person_role"]),
      entityTypes: ["person_role"],
    },
    {
      id: "projects",
      label: "Projects",
      colorKey: "team",
      count: sum(["project"]),
      entityTypes: ["project"],
    },
    {
      id: "systems",
      label: "Systems",
      colorKey: "system",
      count: sum(["system", "environment", "integration"]),
      entityTypes: ["system", "environment", "integration"],
    },
    {
      id: "data",
      label: "Data sources",
      colorKey: "data",
      count: sum(["data_source", "table_schema"]),
      entityTypes: ["data_source", "table_schema"],
    },
    {
      id: "terms",
      label: "Domains",
      colorKey: "term",
      count: DOMAINS.length,
      entityTypes: [],
    },
    {
      id: "units",
      label: "Work entities",
      colorKey: "unit",
      count: sum(["workflow", "requirement", "use_case", "test_case", "milestone", "decision", "action_item"]),
      entityTypes: ["workflow", "requirement", "use_case", "test_case", "milestone", "decision", "action_item"],
    },
  ];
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

/** Proposed ontology changes derived from seed/status — write path is flag F9. */
export function proposedOntologyChanges(entities: SeedEntity[]): OntologyProposal[] {
  return entities
    .filter((entity) => isSuggestedEntity(entity))
    .map((entity) => {
      const typeLabel = ENTITY_LABEL[entity.type];
      return {
        id: `proposal-${entity.id}`,
        kind: "Add entity" as const,
        actionLabel: `Add ${typeLabel.toLowerCase()}`,
        title: `New ${typeLabel.toLowerCase()} \`${shortId(entity.id)}\``,
        summary: entity.summary || `${typeLabel} waiting for steward confirmation.`,
        entityId: entity.id,
        entityType: entity.type,
        color: entityTypeColor(entity.type),
        colorKey: entityColorKey(entity.type),
        name: entity.name,
      };
    });
}

export function proposalOrderLabel(index: number, kind: OntologyProposal["kind"]): string {
  return `${index + 1} · ${kind}`;
}

export function isSuggestedEntity(entity: SeedEntity): boolean {
  return String(entity.status ?? entity.state ?? "").toLowerCase() === "proposed";
}

/**
 * Full ontology neighborhood for the Neo4j-style graph.
 * Positions come from the deterministic layout helper.
 */
export function buildOntologyGraph(
  entities: SeedEntity[],
  relationships: SeedRelationship[],
): OntologyGraphModel {
  const suggestedIds = new Set(entities.filter(isSuggestedEntity).map((entity) => entity.id));

  const degree = new Map<string, number>();
  for (const rel of relationships) {
    degree.set(rel.from, (degree.get(rel.from) ?? 0) + 1);
    degree.set(rel.to, (degree.get(rel.to) ?? 0) + 1);
  }

  const preferred = [
    ...entities.filter((entity) => suggestedIds.has(entity.id)),
    ...entities.filter((entity) => (degree.get(entity.id) ?? 0) > 0),
    ...entities,
  ];
  const picked: SeedEntity[] = [];
  const seen = new Set<string>();
  for (const entity of preferred) {
    if (seen.has(entity.id)) continue;
    seen.add(entity.id);
    picked.push(entity);
    if (picked.length >= 14) break;
  }

  if (picked.length === 0) {
    return { nodes: [], edges: [], width: GRAPH_WIDTH, height: GRAPH_HEIGHT };
  }

  const nodeIds = new Set(picked.map((entity) => entity.id));
  const edgeInputs = relationships
    .filter((rel) => nodeIds.has(rel.from) && nodeIds.has(rel.to))
    .map((rel) => ({ from: rel.from, to: rel.to }));

  const positions = layoutGraph(
    picked.map((entity) => ({ id: entity.id })),
    edgeInputs,
    { width: GRAPH_WIDTH, height: GRAPH_HEIGHT, seed: 0xf17ced01, iterations: 200, idealLength: 190, padding: 64 },
  );
  const byPos = new Map(positions.map((p) => [p.id, p]));

  const nodes: GraphNode[] = picked.map((entity) => {
    const suggested = suggestedIds.has(entity.id) || isSuggestedEntity(entity);
    const colorKey = entityColorKey(entity.type);
    const pos = byPos.get(entity.id) ?? { x: GRAPH_WIDTH / 2, y: GRAPH_HEIGHT / 2 };
    return {
      id: entity.id,
      label: entity.name,
      name: entity.name,
      type: entity.type,
      typeLabel: ENTITY_LABEL[entity.type],
      color: entityTypeColor(entity.type),
      colorKey,
      fill: suggested ? entityTypeFill(entity.type) : entityTypeColor(entity.type),
      proposed: suggested,
      suggested,
      summary: entity.summary,
      x: pos.x,
      y: pos.y,
    };
  });

  const edges: GraphEdge[] = relationships
    .filter((rel) => nodeIds.has(rel.from) && nodeIds.has(rel.to))
    .map((rel) => {
      const suggested = suggestedIds.has(rel.from) || suggestedIds.has(rel.to);
      return {
        id: rel.id,
        from: rel.from,
        to: rel.to,
        label: humanizeEdgeLabel(rel.type),
        dashed: suggested,
        suggested,
      };
    });

  return { nodes, edges, width: GRAPH_WIDTH, height: GRAPH_HEIGHT };
}

/** @deprecated Prefer `buildOntologyGraph`. Kept so older previews keep compiling. */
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

  const edgeInputs = relationships
    .filter((rel) => picked.some((e) => e.id === rel.from) && picked.some((e) => e.id === rel.to))
    .map((rel) => ({ from: rel.from, to: rel.to }));
  const positions = layoutGraph(
    picked.map((entity) => ({ id: entity.id })),
    edgeInputs,
    { width: 490, height: 580, seed: 0xf17ced01, iterations: 80, padding: 40, idealLength: 120, nodeRadius: 20 },
  );
  const byPos = new Map(positions.map((p) => [p.id, p]));

  const nodes: GraphNode[] = picked.map((entity) => {
    const suggested = proposedIds.has(entity.id) || isSuggestedEntity(entity);
    const colorKey = entityColorKey(entity.type);
    const pos = byPos.get(entity.id) ?? { x: 245, y: 290 };
    return {
      id: entity.id,
      label: shortId(entity.id),
      name: entity.name,
      type: entity.type,
      typeLabel: ENTITY_LABEL[entity.type],
      color: entityTypeColor(entity.type),
      colorKey,
      fill: suggested ? entityTypeFill(entity.type) : entityTypeColor(entity.type),
      proposed: suggested,
      suggested,
      summary: entity.summary,
      x: pos.x,
      y: pos.y,
    };
  });

  const nodeIds = new Set(nodes.map((node) => node.id));
  const edges: GraphEdge[] = relationships
    .filter((rel) => nodeIds.has(rel.from) && nodeIds.has(rel.to))
    .slice(0, 8)
    .map((rel) => {
      const suggested = proposedIds.has(rel.from) || proposedIds.has(rel.to);
      return {
        id: rel.id,
        from: rel.from,
        to: rel.to,
        label: humanizeEdgeLabel(rel.type),
        dashed: suggested,
        suggested,
      };
    });

  return { nodes, edges };
}

export function shortId(id: string): string {
  const parts = id.split(".");
  return parts[parts.length - 1] ?? id;
}

export function humanizeEdgeLabel(type: string): string {
  return type.replace(/[_-]+/g, " ").trim();
}

function countByType(entities: SeedEntity[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const entity of entities) {
    map.set(entity.type, (map.get(entity.type) ?? 0) + 1);
  }
  return map;
}
