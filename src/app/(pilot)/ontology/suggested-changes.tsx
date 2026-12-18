import { Button, EmptyState, StatusIcon } from "@/components/v2";
import type { OntologyProposal } from "@/lib/v2/ontology-ui";

export function SuggestedChanges({
  proposals,
  selectedEntityId,
  onSelect,
  compact = false,
}: {
  proposals: OntologyProposal[];
  selectedEntityId?: string | null;
  onSelect?: (entityId: string) => void;
  compact?: boolean;
}) {
  if (proposals.length === 0) {
    return (
      <EmptyState title="No suggested changes">
        <p>Entities marked proposed in the seed appear here. Applying them as a draft PR needs a write-scoped token (F9).</p>
      </EmptyState>
    );
  }

  return (
    <div className="onto-suggest">
      {proposals.map((proposal) => {
        const selected = proposal.entityId === selectedEntityId;
        const body = (
          <>
            <div className="onto-suggest-row">
              <StatusIcon status="Proposed" />
              <span className="onto-suggest-action">{proposal.actionLabel}</span>
              <span className="onto-suggest-name">{proposal.name}</span>
            </div>
            <div className="onto-suggest-fix">{proposal.summary}</div>
          </>
        );
        if (onSelect) {
          return (
            <button
              key={proposal.id}
              type="button"
              className={`onto-suggest-item${selected ? " is-selected" : ""}`}
              onClick={() => onSelect(proposal.entityId)}
            >
              {body}
            </button>
          );
        }
        return (
          <div key={proposal.id} className="onto-suggest-item">
            {body}
          </div>
        );
      })}
      {!compact ? (
        <>
          <p className="onto-suggest-note">Nothing changes until you apply. Applying opens a change request.</p>
          <div className="onto-suggest-actions">
            <Button disabled>Discard</Button>
            <Button variant="primary" disabled>
              Apply {proposals.length} {proposals.length === 1 ? "change" : "changes"}
            </Button>
          </div>
        </>
      ) : null}
    </div>
  );
}

export function ApplyChangesButton({ count }: { count: number }) {
  return (
    <Button variant="primary" disabled title="Needs a write-scoped knowledge-repo token (F9)">
      Apply {count} {count === 1 ? "change" : "changes"}
    </Button>
  );
}
