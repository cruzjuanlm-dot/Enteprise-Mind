import Link from "next/link";
import { Button, Card, CardBody, CardHeader, EmptyState } from "@/components/v2";
import { DOMAINS } from "@/lib/frontmatter";
import type { OntologyDeclaration, SeedEntity, SeedRelationship } from "@/lib/ontology";
import { ENTITY_LABEL } from "@/lib/ontology";
import {
  buildGraphPreview,
  buildOntologyNav,
  entitiesForNav,
  groupLabel,
  proposalOrderLabel,
  proposedOntologyChanges,
  selectNavItem,
  shortId,
  type OntologyGroupId,
  type OntologyNavItem,
} from "@/lib/v2/ontology-view";

const GROUP_ORDER: OntologyGroupId[] = ["people", "systems", "language", "work", "schema"];

export function OntologyBrowser({
  entities,
  relationships,
  declarations,
  selectedId,
  relationshipTypeCount,
}: {
  entities: SeedEntity[];
  relationships: SeedRelationship[];
  declarations: OntologyDeclaration[];
  selectedId: string | null;
  relationshipTypeCount: number;
}) {
  const nav = buildOntologyNav(entities, declarations, relationshipTypeCount);
  const selected = selectNavItem(nav, selectedId);
  const proposals = proposedOntologyChanges(entities);
  const proposedIds = new Set(proposals.map((proposal) => proposal.entityId));
  const graph = buildGraphPreview(entities, relationships, selected.entityTypes, proposedIds);
  const listed = entitiesForNav(entities, selected);

  return (
    <div className="v2-ontology-grid">
      <Card>
        <CardHeader title="Entity types" meta={<span className="v2-muted">Official names</span>} />
        <div style={{ paddingBottom: 8 }}>
          {GROUP_ORDER.map((group) => {
            const items = nav.filter((item) => item.group === group);
            if (items.length === 0) return null;
            return (
              <div key={group}>
                <div className={`v2-lbl v2-onto-group ${group === "schema" ? "v2-onto-group-schema" : ""}`}>
                  {groupLabel(group)}
                </div>
                {items.map((item) => (
                  <NavRow key={item.id} item={item} active={item.id === selected.id} />
                ))}
              </div>
            );
          })}
        </div>
      </Card>

      <div style={{ display: "grid", gap: 16 }}>
        <Card>
          <CardHeader
            title={selected.label}
            meta={
              selected.kind === "entities"
                ? `${listed.length} official name${listed.length === 1 ? "" : "s"}`
                : selected.kind === "domains"
                  ? `${DOMAINS.length} domains`
                  : "Schema catalog"
            }
          />
          <CardBody>
            {selected.kind === "domains" ? (
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
                {DOMAINS.map((domain) => (
                  <li key={domain} className="v2-ink" style={{ fontWeight: 500 }}>
                    <code>{domain}</code>
                    <span className="v2-muted" style={{ marginLeft: 8, fontWeight: 400 }}>
                      value-flow domain
                    </span>
                  </li>
                ))}
              </ul>
            ) : selected.kind === "schema" ? (
              <SchemaPanel selectedId={selected.id} declarations={declarations} relationshipTypeCount={relationshipTypeCount} />
            ) : listed.length === 0 ? (
              <EmptyState title={`No ${selected.label.toLowerCase()} yet`}>
                <p>Official names for this type come from `ontology/seed` (and entity schemas under `ontology/entities/`).</p>
              </EmptyState>
            ) : (
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 10 }}>
                {listed.map((entity) => (
                  <li key={entity.id} id={entity.id} style={{ display: "grid", gap: 4 }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <span className="v2-et" style={{ background: selected.color }} />
                      <span className="v2-ink" style={{ fontWeight: 600 }}>
                        {entity.name}
                      </span>
                      <span className="v2-id" style={{ marginLeft: "auto" }}>
                        {entity.id}
                      </span>
                    </div>
                    <p className="v2-muted" style={{ fontSize: 12.5, lineHeight: 1.45, paddingLeft: 18 }}>
                      {entity.summary}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Proposed changes"
            meta={
              <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
                <span className="v2-mini v2-mini-w">Preview · not applied</span>
                <span className="v2-muted" style={{ fontSize: 12 }}>
                  From seed status · Hearthline
                </span>
              </span>
            }
          />
          <CardBody className="v2-proposal-stack">
            {proposals.length === 0 ? (
              <EmptyState title="No proposed ontology changes">
                <p>
                  Entities marked proposed in the seed would appear here. Applying them as a draft PR needs a steward write
                  path (see Needs owner approval).
                </p>
              </EmptyState>
            ) : (
              <>
                {proposals.map((proposal, index) => (
                  <div key={proposal.id} className={`v2-finding ${index === 0 ? "v2-finding-on" : ""}`}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span className="v2-finding-kind">{proposalOrderLabel(index, proposal.kind)}</span>
                      <span className="v2-cb v2-cb-on" aria-hidden="true">
                        <svg className="v2-ic" viewBox="0 0 24 24">
                          <path d="M20 6 9 17l-5-5" />
                        </svg>
                      </span>
                    </div>
                    <div className="v2-ink" style={{ fontWeight: 600, margin: "7px 0 4px" }}>
                      {proposal.title}
                    </div>
                    <div style={{ fontSize: 12.5, lineHeight: 1.5 }}>
                      <span className="v2-et" style={{ background: proposal.color, marginRight: 6 }} />
                      {proposal.summary}
                    </div>
                    <div className="v2-muted" style={{ fontSize: 12, marginTop: 8 }}>
                      {ENTITY_LABEL[proposal.entityType]} · {proposal.entityId}
                    </div>
                  </div>
                ))}
                <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                  <Button disabled>Discard</Button>
                  <Button variant="primary" disabled>
                    Apply {proposals.length} as draft PR
                  </Button>
                </div>
                <p className="v2-muted" style={{ fontSize: 12 }}>
                  Ontology is Git-owned. Applying would open a draft PR. Nothing changes until a steward approves it. This
                  screen is preview-only in this PR.
                </p>
              </>
            )}
          </CardBody>
        </Card>
      </div>

      <Card className="v2-onto-graph">
        <CardHeader
          title="Graph preview"
          meta={
            <span className="v2-seg">
              <span>Model</span>
              <span className="on">Graph preview</span>
            </span>
          }
        />
        {graph.nodes.length === 0 ? (
          <CardBody>
            <EmptyState title="No graph for this selection">
              <p>Pick a type with entities, or add relationships in the seed.</p>
            </EmptyState>
          </CardBody>
        ) : (
          <>
            <div style={{ padding: "8px 12px 4px" }}>
              <OntologyGraph nodes={graph.nodes} edges={graph.edges} />
            </div>
            <div className="v2-graph-legend">
              <span>
                <span className="v2-et" style={{ background: "#475569" }} />
                Role
              </span>
              <span>
                <span className="v2-et" style={{ background: "#8A5A12" }} />
                Project
              </span>
              <span>
                <span className="v2-et" style={{ background: "#1B3B6F" }} />
                System
              </span>
              <span>
                <span className="v2-et" style={{ background: "#0F766E" }} />
                Data source
              </span>
              <span className="v2-muted">Dashed = proposed</span>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}

function NavRow({ item, active }: { item: OntologyNavItem; active: boolean }) {
  return (
    <Link
      href={`/ontology?type=${encodeURIComponent(item.id)}`}
      className={`v2-onto-nav-row ${active ? "on" : ""}`}
      aria-current={active ? "page" : undefined}
    >
      <span className="v2-et" style={{ background: item.color }} />
      <span>{item.label}</span>
      <span className="v2-sha">{item.kind === "schema" && item.id === "relationships-yaml" ? "catalog" : item.count}</span>
    </Link>
  );
}

function SchemaPanel({
  selectedId,
  declarations,
  relationshipTypeCount,
}: {
  selectedId: string;
  declarations: OntologyDeclaration[];
  relationshipTypeCount: number;
}) {
  if (selectedId === "relationship-types") {
    return (
      <p className="v2-muted" style={{ lineHeight: 1.5 }}>
        `{relationshipTypeCount}` legal edge types are declared in `ontology/relationships.yaml`. Instance rows live in the
        seed relationships file.
      </p>
    );
  }
  return (
    <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
      {declarations.map((declaration) => (
        <li key={declaration.type} style={{ fontSize: 13 }}>
          <span className="v2-ink" style={{ fontWeight: 600 }}>
            {declaration.title}
          </span>
          <span className="v2-muted">
            {" "}
            · source {declaration.sourceOfTruth} · mirror {declaration.mirrorDirection}
          </span>
        </li>
      ))}
    </ul>
  );
}

function OntologyGraph({
  nodes,
  edges,
}: {
  nodes: ReturnType<typeof buildGraphPreview>["nodes"];
  edges: ReturnType<typeof buildGraphPreview>["edges"];
}) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  return (
    <svg viewBox="0 0 490 580" className="v2-graph-svg" role="img" aria-label="Ontology relationship preview">
      {edges.map((edge) => {
        const from = byId.get(edge.from);
        const to = byId.get(edge.to);
        if (!from || !to) return null;
        const mx = (from.x + to.x) / 2;
        const my = (from.y + to.y) / 2;
        return (
          <g key={edge.id}>
            <line
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke={edge.dashed ? "#1B3B6F" : "#94A3B8"}
              strokeWidth={1.5}
              strokeDasharray={edge.dashed ? "5 4" : undefined}
            />
            <rect x={mx - 36} y={my - 9} width={72} height={18} rx={4} fill="#fff" stroke="#E6EAEF" />
            <text
              x={mx}
              y={my + 4}
              textAnchor="middle"
              fontFamily="var(--font-mono), monospace"
              fontSize={10.5}
              fontWeight={600}
              fill="#475569"
            >
              {edge.label.slice(0, 12)}
            </text>
          </g>
        );
      })}
      {nodes.map((node) => {
        const width = Math.max(74, node.label.length * 8.2 + 36);
        const x = node.x - width / 2;
        const y = node.y - 16;
        return (
          <g key={node.id}>
            <rect
              x={x}
              y={y}
              width={width}
              height={32}
              rx={6}
              fill={node.fill}
              stroke={node.color}
              strokeWidth={node.proposed ? 1.6 : 1.2}
              strokeDasharray={node.proposed ? "4 3" : undefined}
            />
            <rect x={x + 10} y={y + 12} width={8} height={8} rx={2} fill={node.color} />
            <text
              x={x + 24}
              y={y + 20.5}
              fontFamily="var(--font-mono), monospace"
              fontSize={12}
              fontWeight={600}
              fill="#0F172A"
            >
              {node.label}
            </text>
            {node.proposed ? (
              <text x={x + width - 4} y={y - 5} textAnchor="end" className="v2-graph-new">
                NEW
              </text>
            ) : null}
            <title>{`${shortId(node.id)} (${node.type})`}</title>
          </g>
        );
      })}
    </svg>
  );
}
