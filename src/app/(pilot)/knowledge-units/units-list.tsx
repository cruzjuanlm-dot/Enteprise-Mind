import { LabelChip, List, ListGroup, ListRow, StatusIcon } from "@/components/v2";
import type { UnitStatusGroup } from "@/lib/v2/context-units";

function CrIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="4" cy="3.5" r="1.6" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="4" cy="12.5" r="1.6" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="12" cy="12.5" r="1.6" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M4 5.1v5.8M12 10.9V6.5a2 2 0 0 0-2-2H7.5M9 3l-1.5 1.5L9 6"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function UnitsList({ groups }: { groups: UnitStatusGroup[] }) {
  return (
    <div data-testid="units-list">
      <List>
        {groups.map((group) => (
          <ListGroup
            key={group.status}
            title={
              <>
                <StatusIcon status={group.status} />
                <span>{group.label}</span>
              </>
            }
            count={group.units.length}
          >
            {group.units.map((row) => {
              const href = `/knowledge-units/${encodeURIComponent(row.unit.id)}`;
              return (
                <ListRow key={row.unit.id} href={href} className="ku-row">
                  <span className="ku-id">{row.displayId}</span>
                  <StatusIcon status={row.status} />
                  <span className="ku-title-wrap">
                    <span className="ku-title">{row.unit.title}</span>
                    <span className="ku-row-meta">
                      {row.displayId}
                      {" · "}
                      {row.typeLabel}
                      {" · "}
                      {row.ownerLabel}
                    </span>
                  </span>
                  {row.changeRequestId ? (
                    <span className="ku-cr" title={`In review · ${row.changeRequestId}`}>
                      <CrIcon />
                      {row.changeRequestId}
                    </span>
                  ) : null}
                  <LabelChip entity={row.typeEntity}>{row.typeLabel}</LabelChip>
                  <span className="ku-owner">{row.ownerLabel}</span>
                  <span className="ku-date">{row.dateLabel}</span>
                  <span className="ku-row-date-m">{row.dateLabel}</span>
                </ListRow>
              );
            })}
          </ListGroup>
        ))}
      </List>
    </div>
  );
}
