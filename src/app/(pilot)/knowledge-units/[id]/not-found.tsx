import Link from "next/link";
import { Button, EmptyState, PageHeader, StatusIcon } from "@/components/v2";
import "../knowledge-units-v4.css";

export default function UnitNotFound() {
  return (
    <main>
      <PageHeader title="Unit" />
      <div className="ku-missing">
        <div className="ku-missing-card">
          <EmptyState
            title="We couldn't find that unit"
            icon={<SearchIcon />}
            action={
              <div className="ku-missing-actions">
                <Button href="/knowledge-units" variant="primary">
                  <SearchIcon small />
                  Search knowledge units
                </Button>
                <Button href="/knowledge-units">Back to the list</Button>
              </div>
            }
          >
            <p>It may have been rejected in triage, or the link has a typo.</p>
          </EmptyState>
        </div>
      </div>
    </main>
  );
}

export function UnitNoAccessState({ unitId }: { unitId: string }) {
  return (
    <main>
      <PageHeader title={unitId} />
      <div className="ku-missing">
        <div className="ku-missing-card is-access">
          <EmptyState
            title="This project is private"
            icon={<LockIcon />}
            action={<Button type="button" disabled>Request access</Button>}
          >
            <p>Ask a steward of the project for access. We don&apos;t show its units until you have it.</p>
          </EmptyState>
        </div>
      </div>
    </main>
  );
}

export function UnitMissingState({
  unitId,
  suggestions,
}: {
  unitId: string;
  suggestions: Array<{ id: string; title: string; status: string; displayId: string }>;
}) {
  return (
    <main>
      <PageHeader title={unitId} />
      <div className="ku-missing">
        <div className="ku-missing-card">
          <EmptyState
            title={`We couldn't find ${unitId}`}
            icon={<SearchIcon />}
            action={
              <div className="ku-missing-actions">
                <Button href="/knowledge-units" variant="primary">
                  <SearchIcon small />
                  Search knowledge units
                </Button>
                <Button href="/knowledge-units">Back to the list</Button>
              </div>
            }
          >
            <p>It may have been rejected in triage, or the link has a typo. These two from the same meeting look close:</p>
            {suggestions.length > 0 ? (
              <div className="ku-suggest">
                {suggestions.map((row) => (
                  <Link
                    key={row.id}
                    href={`/knowledge-units/${encodeURIComponent(row.id)}`}
                    className="v2-list-row ku-row"
                  >
                    <StatusIcon status={row.status} />
                    <span className="ku-id">{row.displayId}</span>
                    <span className="ku-conn-title">{row.title}</span>
                  </Link>
                ))}
              </div>
            ) : null}
          </EmptyState>
        </div>
      </div>
    </main>
  );
}

function SearchIcon({ small = false }: { small?: boolean }) {
  const size = small ? 14 : 18;
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M10.5 10.5 14 14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
