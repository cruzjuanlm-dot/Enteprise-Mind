import Link from "next/link";
import { EmptyState, PageHeader, StatusPill } from "@/components/v2";
import { TriageTabs } from "@/components/v2/triage-tabs";
import { deskSnapshot } from "@/lib/desk/store";
import { captureQueue } from "@/lib/hearthline-fixtures";

export const metadata = { title: "Triage & conflicts · Flux" };

export default function TriagePage() {
  const proposed = deskSnapshot().proposals.filter((proposal) => proposal.status === "proposed").length;
  const sample = captureQueue();

  return (
    <main>
      <PageHeader
        title="Triage & conflicts"
        description="Resolve conflicts and open questions before they become governed units. Reviews stay on the Reviews tab."
      />
      <TriageTabs active="conflicts" reviewCount={proposed} />
      {sample.length === 0 ? (
        <EmptyState title="No conflicts in triage" action={<Link href="/capture">Open capture</Link>}>
          <p>When capture proposes overlapping units, they will appear here.</p>
        </EmptyState>
      ) : (
        <section className="v2-card">
          <div className="v2-card-h">
            <h2>Sample queue</h2>
            <span className="v2-muted">{sample.length}</span>
          </div>
          <ul className="queue">
            {sample.map((item) => (
              <li key={item.id}>
                <div>
                  <div className="cluster">
                    <StatusPill status={item.status} />
                    <span className="meta mono">{item.id}</span>
                  </div>
                  <p className="queue-title">{item.title}</p>
                  <p className="meta">{item.meeting}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="panel-body meta">
            Sample rows are not stored. <Link href="/triage/reviews">Open reviews</Link> for session proposals.
          </p>
        </section>
      )}
    </main>
  );
}
