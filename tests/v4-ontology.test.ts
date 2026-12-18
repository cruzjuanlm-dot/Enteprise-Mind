import assert from "node:assert/strict";
import test from "node:test";
import { createRng, layoutGraph } from "../src/lib/v2/graph-layout";
import {
  buildOntologyGraph,
  entityColorKey,
  isSuggestedEntity,
  proposedOntologyChanges,
} from "../src/lib/v2/ontology-view";
import { loadSeedEntities, loadSeedRelationships } from "../src/lib/ontology";

test("graph layout is deterministic for the same input", () => {
  const nodes = [
    { id: "a" },
    { id: "b" },
    { id: "c" },
    { id: "d" },
  ];
  const edges = [
    { from: "a", to: "b" },
    { from: "b", to: "c" },
    { from: "c", to: "d" },
    { from: "a", to: "d" },
  ];
  const first = layoutGraph(nodes, edges, { seed: 0xf17ced01, iterations: 80 });
  const second = layoutGraph(nodes, edges, { seed: 0xf17ced01, iterations: 80 });
  assert.deepEqual(first, second);
  assert.equal(first.length, 4);
});

test("graph layout keeps positions inside the viewBox", () => {
  const width = 870;
  const height = 790;
  const padding = 48;
  const nodeRadius = 28;
  const entities = loadSeedEntities();
  const relationships = loadSeedRelationships();
  const positions = layoutGraph(
    entities.map((entity) => ({ id: entity.id })),
    relationships.map((rel) => ({ from: rel.from, to: rel.to })),
    { width, height, padding, nodeRadius, seed: 0xf17ced01, iterations: 120 },
  );

  const minX = padding + nodeRadius;
  const maxX = width - padding - nodeRadius;
  const minY = padding + nodeRadius;
  const maxY = height - padding - nodeRadius;

  for (const pos of positions) {
    assert.ok(pos.x >= minX - 0.05, `${pos.id} x ${pos.x} < ${minX}`);
    assert.ok(pos.x <= maxX + 0.05, `${pos.id} x ${pos.x} > ${maxX}`);
    assert.ok(pos.y >= minY - 0.05, `${pos.id} y ${pos.y} < ${minY}`);
    assert.ok(pos.y <= maxY + 0.05, `${pos.id} y ${pos.y} > ${maxY}`);
  }
});

test("ontology graph edges reference existing nodes and flag suggested", () => {
  const entities = loadSeedEntities();
  const relationships = loadSeedRelationships();
  const graph = buildOntologyGraph(entities, relationships);

  assert.ok(graph.nodes.length >= 3);
  const ids = new Set(graph.nodes.map((node) => node.id));
  for (const edge of graph.edges) {
    assert.ok(ids.has(edge.from), `missing from ${edge.from}`);
    assert.ok(ids.has(edge.to), `missing to ${edge.to}`);
  }

  const suggestedNodes = graph.nodes.filter((node) => node.suggested);
  assert.ok(suggestedNodes.length >= 1);
  assert.ok(suggestedNodes.every((node) => node.proposed === true));
  assert.ok(suggestedNodes.some((node) => node.id === "system.glaze-notebook"));

  const glaze = graph.nodes.find((node) => node.id === "system.glaze-notebook")!;
  assert.equal(glaze.colorKey, "system");
  assert.equal(entityColorKey("person_role"), "role");
  assert.equal(entityColorKey("project"), "team");
  assert.equal(entityColorKey("data_source"), "data");
});

test("proposed ontology changes stay seed-backed and suggested-flagged", () => {
  const entities = loadSeedEntities();
  const proposals = proposedOntologyChanges(entities);
  assert.ok(proposals.some((proposal) => proposal.entityId === "system.glaze-notebook"));
  const glaze = entities.find((entity) => entity.id === "system.glaze-notebook")!;
  assert.equal(isSuggestedEntity(glaze), true);
});

test("createRng is deterministic", () => {
  const a = createRng(99);
  const b = createRng(99);
  assert.equal(a(), b());
  assert.equal(a(), b());
});
