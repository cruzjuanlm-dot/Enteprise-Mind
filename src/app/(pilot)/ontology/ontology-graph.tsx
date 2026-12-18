"use client";

import type { KeyboardEvent } from "react";
import { entityColorVar, type GraphEdge, type GraphNode } from "@/lib/v2/ontology-ui";

const EDGE_COLOR = "#8b8e95";
const ACCENT = "#5e6ad2";

export function OntologyGraph({
  nodes,
  edges,
  width,
  height,
  selectedId,
  onSelect,
}: {
  nodes: GraphNode[];
  edges: GraphEdge[];
  width: number;
  height: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const byId = new Map(nodes.map((node) => [node.id, node]));

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="onto-graph-svg"
      role="img"
      aria-label="Ontology relationship graph"
    >
      <defs>
        <marker id="onto-edge" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0L8 4L0 8z" fill={EDGE_COLOR} />
        </marker>
        <marker id="onto-edge-suggested" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0L8 4L0 8z" fill={ACCENT} />
        </marker>
      </defs>

      {edges.map((edge) => {
        const from = byId.get(edge.from);
        const to = byId.get(edge.to);
        if (!from || !to) return null;
        const fr = nodeRadius(from);
        const tr = nodeRadius(to);
        const { x1, y1, x2, y2 } = shortenLine(from.x, from.y, to.x, to.y, fr, tr);
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const labelWidth = Math.max(34, edge.label.length * 6.2 + 12);
        const suggested = edge.suggested || edge.dashed;
        return (
          <g key={edge.id} className="onto-edge">
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={suggested ? ACCENT : EDGE_COLOR}
              strokeWidth={1.3}
              strokeDasharray={suggested ? "4 3" : undefined}
              markerEnd={suggested ? "url(#onto-edge-suggested)" : "url(#onto-edge)"}
            />
            <g className="onto-edge-label">
              <rect x={mx - labelWidth / 2} y={my - 9} width={labelWidth} height={18} rx={4} fill="#fff" />
              <text x={mx} y={my + 4} textAnchor="middle" fontSize={11} fontWeight={500} fill="#62656c">
                {edge.label}
              </text>
            </g>
          </g>
        );
      })}

      {nodes.map((node) => {
        const r = nodeRadius(node);
        const color = entityColorVar(node.colorKey);
        const isSelected = node.id === selectedId;
        return (
          <g
            key={node.id}
            className={`onto-node${isSelected ? " is-selected" : ""}`}
            transform={`translate(${node.x} ${node.y})`}
            role="button"
            tabIndex={0}
            aria-label={`${node.name}, ${node.typeLabel}${node.suggested ? ", suggested" : ""}`}
            aria-pressed={isSelected}
            onClick={() => onSelect(node.id)}
            onKeyDown={(event: KeyboardEvent<SVGGElement>) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSelect(node.id);
              }
            }}
          >
            {isSelected ? <circle r={r + 5} fill="none" stroke="var(--accent)" strokeWidth={2} /> : null}
            <circle
              className="onto-node-circle"
              r={r}
              fill={color}
              fillOpacity={node.suggested ? 0.14 : 1}
              stroke={node.suggested ? color : "transparent"}
              strokeWidth={node.suggested ? 1.6 : 0}
              strokeDasharray={node.suggested ? "4 3" : undefined}
            />
            <text y={r + 16} textAnchor="middle" fontSize={12} fontWeight={500} fill="#1b1c1f">
              {truncateLabel(node.label, 22)}
            </text>
            <title>{`${node.name} (${node.typeLabel}${node.suggested ? ", suggested" : ""})`}</title>
          </g>
        );
      })}
    </svg>
  );
}

function nodeRadius(node: GraphNode): number {
  return node.suggested ? 26 : 22;
}

function shortenLine(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  r1: number,
  r2: number,
): { x1: number; y1: number; x2: number; y2: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.sqrt(dx * dx + dy * dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  return {
    x1: x1 + ux * r1,
    y1: y1 + uy * r1,
    x2: x2 - ux * (r2 + 6),
    y2: y2 - uy * (r2 + 6),
  };
}

function truncateLabel(label: string, max: number): string {
  if (label.length <= max) return label;
  return `${label.slice(0, max - 1)}…`;
}
