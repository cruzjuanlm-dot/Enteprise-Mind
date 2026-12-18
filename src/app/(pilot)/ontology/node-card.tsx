import type { NodeCardModel } from "@/lib/v2/ontology-ui";

export function NodeCard({
  card,
  className = "",
}: {
  card: NodeCardModel;
  className?: string;
}) {
  return (
    <aside className={`onto-node-card ${className}`.trim()} aria-label={`${card.name} details`}>
      <div className="onto-node-card-h">
        <span className="v2-entity-dot" data-entity={card.colorKey} />
        <b>{card.name}</b>
      </div>
      <div className="onto-node-card-meta">
        {card.typeLabel}
        {card.suggested ? " · suggested" : ""}
      </div>
      {card.summary ? <p className="onto-node-card-summary">{card.summary}</p> : null}
      {card.properties.map((row) => (
        <div key={`${row.key}-${row.value}`} className="onto-pr">
          <span className="onto-pr-k">{row.key}</span>
          <span className="onto-pr-v">{row.value}</span>
        </div>
      ))}
    </aside>
  );
}
