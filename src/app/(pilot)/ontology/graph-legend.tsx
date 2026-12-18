import type { EntityColorKey } from "@/lib/v2/ontology-ui";

const ITEMS: { key: EntityColorKey; label: string }[] = [
  { key: "role", label: "Role" },
  { key: "team", label: "Project" },
  { key: "system", label: "System" },
  { key: "data", label: "Data source" },
  { key: "term", label: "Domain" },
  { key: "unit", label: "Work" },
];

export function GraphLegend() {
  return (
    <div className="onto-legend" aria-label="Graph legend">
      {ITEMS.map((item) => (
        <span key={item.key} className="onto-legend-item">
          <span className="v2-entity-dot" data-entity={item.key} />
          {item.label}
        </span>
      ))}
      <span className="onto-legend-item onto-legend-suggested">
        <svg width="22" height="6" aria-hidden="true">
          <line x1="0" y1="3" x2="22" y2="3" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="4 3" />
        </svg>
        Suggested
      </span>
    </div>
  );
}
