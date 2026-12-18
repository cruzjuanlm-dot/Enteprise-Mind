/** Client-safe ontology graph types and helpers (no Node.js imports). */

export type EntityColorKey = "role" | "team" | "system" | "data" | "term" | "unit";

export type GraphNode = {
  id: string;
  label: string;
  name: string;
  type: string;
  typeLabel: string;
  color: string;
  colorKey: EntityColorKey;
  fill: string;
  /** @deprecated Prefer `suggested`. */
  proposed: boolean;
  suggested: boolean;
  summary: string;
  x: number;
  y: number;
};

export type GraphEdge = {
  id: string;
  from: string;
  to: string;
  label: string;
  dashed: boolean;
  suggested: boolean;
};

export type OntologyTypeRow = {
  id: string;
  label: string;
  colorKey: EntityColorKey;
  count: number;
  entityTypes: string[];
};

export type OntologyProposal = {
  id: string;
  kind: "Add entity" | "Update entity";
  actionLabel: string;
  title: string;
  summary: string;
  entityId: string;
  entityType: string;
  color: string;
  colorKey: EntityColorKey;
  name: string;
};

export type NodeCardModel = {
  id: string;
  name: string;
  label: string;
  typeLabel: string;
  colorKey: EntityColorKey;
  suggested: boolean;
  summary: string;
  properties: { key: string; value: string }[];
};

export type OntologyGraphModel = {
  nodes: GraphNode[];
  edges: GraphEdge[];
  width: number;
  height: number;
};

export function entityColorVar(key: EntityColorKey): string {
  return `var(--ent-${key})`;
}

export function buildNodeCard(node: GraphNode, nodes: GraphNode[], edges: GraphEdge[]): NodeCardModel {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const properties: { key: string; value: string }[] = [];

  for (const edge of edges) {
    if (edge.from === node.id) {
      const other = byId.get(edge.to);
      if (other) properties.push({ key: edge.label, value: other.name });
    } else if (edge.to === node.id) {
      const other = byId.get(edge.from);
      if (other) properties.push({ key: `${edge.label} ←`, value: other.name });
    }
  }

  return {
    id: node.id,
    name: node.name,
    label: node.label,
    typeLabel: node.typeLabel,
    colorKey: node.colorKey,
    suggested: node.suggested,
    summary: node.summary,
    properties: properties.slice(0, 6),
  };
}
