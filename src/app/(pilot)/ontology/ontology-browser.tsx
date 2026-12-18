"use client";

import { useState } from "react";
import { BottomSheet, EmptyState, List, ListColumns, ListGroup, ListRow } from "@/components/v2";
import {
  buildNodeCard,
  type GraphEdge,
  type GraphNode,
  type OntologyGraphModel,
  type OntologyProposal,
  type OntologyTypeRow,
} from "@/lib/v2/ontology-ui";
import { GraphLegend } from "./graph-legend";
import { NodeCard } from "./node-card";
import { OntologyGraph } from "./ontology-graph";
import { ApplyChangesButton, SuggestedChanges } from "./suggested-changes";

export type OntologyViewMode = "graph" | "list";
export type OntologyPageMode = OntologyViewMode | "suggested";

export function OntologyBrowser({
  graph,
  proposals,
  typeRows,
  view = "graph",
  mode = "graph",
}: {
  graph: OntologyGraphModel;
  proposals: OntologyProposal[];
  typeRows: OntologyTypeRow[];
  view?: OntologyViewMode;
  mode?: OntologyPageMode;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const suggested = graph.nodes.find((node) => node.suggested);
    return suggested?.id ?? graph.nodes[0]?.id ?? null;
  });
  const [sheetOpen, setSheetOpen] = useState(false);

  const selectedNode = graph.nodes.find((node) => node.id === selectedId) ?? null;
  const card = selectedNode ? buildNodeCard(selectedNode, graph.nodes, graph.edges) : null;
  const layoutClass =
    mode === "suggested" ? "is-suggested" : view === "list" ? "is-list" : "is-graph";

  function selectNode(id: string) {
    setSelectedId(id);
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 720px)").matches) {
      setSheetOpen(true);
    }
  }

  return (
    <div className={`onto-layout ${layoutClass}`.trim()}>
      <aside className="onto-rail" aria-label="Types and suggested changes">
        <div className="onto-gh">
          <Chevron />
          <span>Types</span>
        </div>
        {typeRows.map((row) => (
          <div key={row.id} className="onto-type-row">
            <span className="v2-entity-dot" data-entity={row.colorKey} />
            <span className="onto-type-label">{row.label}</span>
            <span className="onto-type-count">{row.count}</span>
          </div>
        ))}

        <div className="onto-gh">
          <Chevron />
          <span>Suggested changes</span>
          <span className="onto-gh-meta">{proposals.length}</span>
        </div>
        <SuggestedChanges proposals={proposals} selectedEntityId={selectedId} onSelect={selectNode} />
      </aside>

      <div className="onto-main">
        {view === "list" ? (
          <OntologyListView
            nodes={graph.nodes}
            edges={graph.edges}
            selectedId={selectedId}
            onSelect={selectNode}
          />
        ) : graph.nodes.length === 0 ? (
          <EmptyState title="No ontology graph yet">
            <p>Official names and relationships come from `ontology/seed`. Add entities to see the graph.</p>
          </EmptyState>
        ) : (
          <div className="onto-canvas">
            <OntologyGraph
              nodes={graph.nodes}
              edges={graph.edges}
              width={graph.width}
              height={graph.height}
              selectedId={selectedId}
              onSelect={selectNode}
            />
            <GraphLegend />
            {card ? <NodeCard card={card} className="onto-node-card-desk" /> : null}
          </div>
        )}
      </div>

      <section className="onto-mobile-suggest" aria-label="Suggested changes">
        <SuggestedChanges proposals={proposals} selectedEntityId={selectedId} onSelect={selectNode} />
      </section>

      <BottomSheet open={sheetOpen && Boolean(card)} title={card?.name} onClose={() => setSheetOpen(false)}>
        {card ? (
          <div className="onto-sheet">
            <div className="onto-sheet-meta">
              <span className="v2-entity-dot" data-entity={card.colorKey} />
              <span>
                {card.typeLabel}
                {card.suggested ? " · suggested" : ""}
              </span>
            </div>
            <p className="onto-sheet-summary">{card.summary || "Nothing changes until you apply."}</p>
            {card.properties.map((row) => (
              <div key={`${row.key}-${row.value}`} className="onto-pr">
                <span className="onto-pr-k">{row.key}</span>
                <span className="onto-pr-v">{row.value}</span>
              </div>
            ))}
            <div className="onto-sheet-actions">
              <button type="button" className="v2-btn" style={{ height: 44, flex: 1 }} onClick={() => setSheetOpen(false)}>
                Close
              </button>
              <div style={{ flex: 1 }}>
                <ApplyChangesButton count={Math.max(proposals.length, 1)} />
              </div>
            </div>
          </div>
        ) : null}
      </BottomSheet>
    </div>
  );
}

function OntologyListView({
  nodes,
  edges,
  selectedId,
  onSelect,
}: {
  nodes: GraphNode[];
  edges: GraphEdge[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  return (
    <div className="onto-list">
      <List>
        <ListGroup title="Nodes" count={nodes.length}>
          <ListColumns className="onto-list-cols">
            <span>Name</span>
            <span>Type</span>
            <span>Id</span>
            <span>State</span>
          </ListColumns>
          {nodes.map((node) => (
            <ListRow
              key={node.id}
              as="button"
              selected={node.id === selectedId}
              onClick={() => onSelect(node.id)}
              className="onto-list-row"
            >
              <span className="onto-list-name">
                <span className="v2-entity-dot" data-entity={node.colorKey} />
                {node.name}
              </span>
              <span className="onto-list-type">{node.typeLabel}</span>
              <span className="onto-list-id">{node.id}</span>
              <span className="onto-list-state">{node.suggested ? "Suggested" : "Official"}</span>
            </ListRow>
          ))}
        </ListGroup>
        <ListGroup title="Edges" count={edges.length}>
          <ListColumns className="onto-list-cols onto-list-cols-edge">
            <span>From</span>
            <span>Relation</span>
            <span>To</span>
          </ListColumns>
          {edges.map((edge) => (
            <ListRow key={edge.id} className="onto-list-row onto-list-row-edge">
              <span>{byId.get(edge.from)?.name ?? edge.from}</span>
              <span className={edge.suggested ? "onto-edge-suggested" : undefined}>{edge.label}</span>
              <span>{byId.get(edge.to)?.name ?? edge.to}</span>
            </ListRow>
          ))}
        </ListGroup>
      </List>
    </div>
  );
}

function Chevron() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
