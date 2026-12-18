/**
 * Deterministic force-directed layout for the Ontology graph.
 * Fixed seed + fixed iteration count → identical positions on server and client.
 */

export type GraphLayoutInputNode = {
  id: string;
};

export type GraphLayoutInputEdge = {
  from: string;
  to: string;
};

export type GraphLayoutPosition = {
  id: string;
  x: number;
  y: number;
};

export type GraphLayoutOptions = {
  width?: number;
  height?: number;
  /** Inclusive padding from the viewBox edge. */
  padding?: number;
  /** Mulberry32 seed. Same seed + same input → same positions. */
  seed?: number;
  /** Fixed iteration count (no early exit). */
  iterations?: number;
  /** Ideal edge length in viewBox units. */
  idealLength?: number;
  /** Node radius used when clamping. */
  nodeRadius?: number;
};

const DEFAULTS = {
  width: 870,
  height: 790,
  padding: 56,
  seed: 0xf17ced01,
  iterations: 200,
  idealLength: 190,
  nodeRadius: 28,
} as const;

/** Mulberry32 — tiny deterministic PRNG. */
export function createRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Place nodes with a short force simulation (repulsion + springs + centering).
 * Pure: no I/O, no Date, no Math.random.
 */
export function layoutGraph(
  nodes: GraphLayoutInputNode[],
  edges: GraphLayoutInputEdge[],
  options: GraphLayoutOptions = {},
): GraphLayoutPosition[] {
  const width = options.width ?? DEFAULTS.width;
  const height = options.height ?? DEFAULTS.height;
  const padding = options.padding ?? DEFAULTS.padding;
  const seed = options.seed ?? DEFAULTS.seed;
  const iterations = options.iterations ?? DEFAULTS.iterations;
  const idealLength = options.idealLength ?? DEFAULTS.idealLength;
  const nodeRadius = options.nodeRadius ?? DEFAULTS.nodeRadius;

  if (nodes.length === 0) return [];

  const rng = createRng(seed);
  const cx = width / 2;
  const cy = height / 2;
  const n = nodes.length;

  // Spread on a ring (and a second ring when crowded) so the sim starts open.
  const positions = nodes.map((node, index) => {
    if (n === 1) return { id: node.id, x: cx, y: cy };
    const ring = n > 8 && index >= Math.ceil(n * 0.55) ? 1 : 0;
    const ringCount = ring === 0 ? Math.min(n, Math.ceil(n * 0.55)) : n - Math.ceil(n * 0.55);
    const ringIndex = ring === 0 ? index : index - Math.ceil(n * 0.55);
    const radius =
      (ring === 0 ? 0.32 : 0.18) * Math.min(width, height) + (rng() - 0.5) * 12;
    const angle = -Math.PI / 2 + (ringIndex * 2 * Math.PI) / Math.max(ringCount, 1) + ring * 0.35;
    return {
      id: node.id,
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    };
  });

  const indexById = new Map(positions.map((p, i) => [p.id, i]));
  const links = edges
    .map((edge) => {
      const a = indexById.get(edge.from);
      const b = indexById.get(edge.to);
      if (a == null || b == null || a === b) return null;
      return { a, b };
    })
    .filter((link): link is { a: number; b: number } => link != null);

  const minX = padding + nodeRadius;
  const maxX = width - padding - nodeRadius;
  const minY = padding + nodeRadius;
  const maxY = height - padding - nodeRadius;

  for (let iter = 0; iter < iterations; iter++) {
    const cool = 1 - iter / iterations;
    const step = 0.85 * cool + 0.08;

    // Pairwise repulsion (strong enough to avoid column collapse)
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const a = positions[i]!;
        const b = positions[j]!;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist2 = dx * dx + dy * dy;
        if (dist2 < 1) {
          dx = (rng() - 0.5) * 2;
          dy = (rng() - 0.5) * 2;
          dist2 = dx * dx + dy * dy;
        }
        const dist = Math.sqrt(dist2);
        const force = ((idealLength * idealLength) / dist) * 0.14 * step;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        a.x -= fx;
        a.y -= fy;
        b.x += fx;
        b.y += fy;
      }
    }

    // Spring attraction along edges (milder than repulsion)
    for (const link of links) {
      const a = positions[link.a]!;
      const b = positions[link.b]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 0.01;
      const force = (dist - idealLength) * 0.045 * step;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      a.x += fx;
      a.y += fy;
      b.x -= fx;
      b.y -= fy;
    }

    // Mild centering so the cloud stays in frame without collapsing
    for (const p of positions) {
      p.x += (cx - p.x) * 0.012 * step;
      p.y += (cy - p.y) * 0.012 * step;
    }

    // Soft bounds during the sim so final clamp barely moves nodes
    if (iter % 5 === 4) {
      for (const p of positions) {
        p.x = clamp(p.x, minX, maxX);
        p.y = clamp(p.y, minY, maxY);
      }
    }
  }

  for (const p of positions) {
    p.x = clamp(p.x, minX, maxX);
    p.y = clamp(p.y, minY, maxY);
  }

  return positions.map((p) => ({
    id: p.id,
    x: round1(p.x),
    y: round1(p.y),
  }));
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return (min + max) / 2;
  return Math.min(max, Math.max(min, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
