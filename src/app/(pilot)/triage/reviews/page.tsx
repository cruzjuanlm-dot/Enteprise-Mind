import Link from "next/link";
import { RefreshWhilePending } from "@/components/refresh";
import { ReviewDecision } from "@/components/review-decision";
import { StatusChip } from "@/components/status-chip";
import { UnitPanel } from "@/components/unit-panel";
import { PageHeader } from "@/components/v2";
import { TriageTabs } from "@/components/v2/triage-tabs";
import { canIngest, canReviewUnit } from "@/lib/authz";
import { captureQueue } from "@/lib/hearthline-fixtures";
import { errorText, UNIT_LABEL } from "@/lib/present";
import { getContext } from "@/lib/session";

export const metadata = { title: "Reviews · Triage · Flux" };

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; state?: string; unit?: string; result?: string }>;
}) {
  const params = await searchParams;
  const { actor, repo } = await getContext();
  if (!actor) {
    const sample = captureQueue();
    const lead = sample[0];
    return (
      <main aria-labelledby="review-heading">
        <PageHeader
          title="Reviews"
          description={
            <>
              This is the Hearthline sample queue. It is not stored. <Link href="/login">Sign in</Link> to review a live
              proposal.
            </>
          }
        />
        <TriageTabs active="reviews" />
        <div className="capture">
          {lead ? (
            <article className="panel">
              <div className="panel-body stack">
                <div className="cluster">
                  <StatusChip status={lead.status} />
                  <StatusChip status="Sample" />
                  <span className="meta mono">{lead.id}</span>
                </div>
                <h2>{lead.title}</h2>
                <h3 className="label">Statement</h3>
                <p>{lead.statement}</p>
                <h3 className="label">Source file</h3>
                <p className="mono">{lead.sourceFile}</p>
                <dl className="fields">
                  <div>
                    <dt>Meeting</dt>
                    <dd>{lead.meeting}</dd>
                  </div>
                  <div>
                    <dt>Meeting date</dt>
                    <dd className="mono">{lead.meetingDate}</dd>
                  </div>
                  <div>
                    <dt>Department</dt>
                    <dd>{lead.department}</dd>
                  </div>
                  <div>
                    <dt>Source</dt>
                    <dd className="mono">{lead.sourceId.slice(0, 19)}…</dd>
                  </div>
                  <div>
                    <dt>Project</dt>
                    <dd>
                      {lead.project} · <span className="mono">{lead.projectId}</span>
                    </dd>
                  </div>
                  <div>
                    <dt>Supersedes</dt>
                    <dd>None</dd>
                  </div>
                </dl>
                <p className="note" data-tone="warning">
                  Unknown fields stay unknown. Accept would publish a governed unit. Reject would keep it out. Neither runs the task. These buttons are off because this row is a sample.
                </p>
                <div className="cluster">
                  <button className="btn" type="button" disabled>
                    Accept
                  </button>
                  <button className="btn danger" type="button" disabled>
                    Reject
                  </button>
                </div>
              </div>
            </article>
          ) : null}
          <aside className="panel" aria-labelledby="sample-queue-heading">
            <div className="panel-heading">
              <div>
                <h2 id="sample-queue-heading">Capture queue</h2>
                <p>Proposed and unresolved sample items.</p>
              </div>
            </div>
            {sample.length === 0 ? (
              <div className="empty-state">
                <p>Nothing is waiting in the sample queue.</p>
              </div>
            ) : (
              <ul className="queue">
                {sample.map((item) => (
                  <li key={item.id}>
                    <div>
                      <span className="queue-title">{item.title}</span>
                      <span className="meta mono">{item.id}</span>
                    </div>
                    <StatusChip status={item.status} />
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      </main>
    );
  }

  const state = params.state === "rejected" ? "rejected" : "proposed";
  const [units, jobs, projects] = await Promise.all([
    repo.listUnits(actor, state),
    repo.listJobs(actor),
    repo.listProjects(actor),
  ]);
  const tenant = await repo.getTenant(actor.memberships[0]?.tenantId ?? "");
  const pending = jobs.some((job) => job.status === "received" || job.status === "stored" || job.status === "extracting");
  const notice = errorText(params.error);
  const result =
    params.result === "accepted"
      ? "Accepted. If the unit was filed on a project, members of that project can now read it. The task was not executed."
      : params.result === "rejected"
        ? "Rejected. The unit stays out of shared context."
        : null;
  const selected = units.find((unit) => unit.id === params.unit) ?? units[0] ?? null;
  const canSubmit = actor.memberships.some((membership) => canIngest(actor, membership.tenantId));
  const projectName = (projectId: string | null) => projects.find((project) => project.id === projectId)?.name ?? null;

  return (
    <main aria-labelledby="review-heading">
      <RefreshWhilePending pending={pending} />
      <PageHeader
        title="Reviews"
        description={
          <>
            Proposed units stay out of shared context until you accept or reject them. Job status stays on{" "}
            <Link href="/jobs">Jobs</Link>. Ready for review is not the same as accepted.
          </>
        }
        actions={
          <nav className="filters" aria-label="Review state">
            <Link href="/triage/reviews" aria-current={state === "proposed" ? "page" : undefined}>
              Proposed
            </Link>
            <Link href="/triage/reviews?state=rejected" aria-current={state === "rejected" ? "page" : undefined}>
              Rejected
            </Link>
          </nav>
        }
      />
      <TriageTabs active="reviews" reviewCount={units.length} />

      {notice ? (
        <p className="notice" data-tone="danger" role="alert">
          {notice}
        </p>
      ) : null}
      {result ? (
        <p className="notice" data-tone={params.result === "rejected" ? "danger" : "success"} role="status">
          {result}
        </p>
      ) : null}
      {pending ? (
        <p className="notice" data-tone="warning" role="status">
          Extraction is still running. This page checks again until the job is ready for review.
        </p>
      ) : null}

      <p className="meta">
        {units.length} {state} {units.length === 1 ? "unit" : "units"}
        {tenant ? ` in ${tenant.name}` : ""}. Order: as extracted.
      </p>

      {units.length === 0 ? (
        <section className="panel">
          <div className="empty-state">
            <h2>{pending ? "Extraction is running" : `No ${state} units`}</h2>
            {pending ? (
              <p>Proposals appear here when extraction finishes. Nothing is shared until you review it.</p>
            ) : canSubmit ? (
              <p>
                {state === "proposed" ? (
                  <>
                    <Link href="/capture/ingest">Submit the fixture transcript</Link> to create proposals. The reader leaves
                    unstated owners, systems, and dates unknown.
                  </>
                ) : (
                  "Rejected proposals stay out of shared context. None are stored for this account."
                )}
              </p>
            ) : (
              <p>This role does not receive proposed units. Open a project to read accepted context.</p>
            )}
          </div>
        </section>
      ) : (
        <div className="capture">
          {selected ? (
            <UnitPanel
              unit={selected}
              projectName={projectName(selected.projectId)}
              actions={
                state === "proposed" && canReviewUnit(actor, selected) ? (
                  <div className="stack-tight">
                    <p className="help" id={`review-effect-${selected.id}`}>
                      {selected.projectId
                        ? `Accept publishes this unit to ${projectName(selected.projectId) ?? "its project"} for project members. Reject keeps it out. Neither action runs the task.`
                        : "This unit is unassigned. Accept will not place it on a project page. Reject keeps it out. Neither action runs the task."}
                    </p>
                    <ReviewDecision
                      unitId={selected.id}
                      unitTitle={selected.title}
                      describedBy={`review-effect-${selected.id}`}
                    />
                  </div>
                ) : null
              }
            />
          ) : null}
          <aside className="panel" aria-labelledby="live-queue-heading">
            <div className="panel-heading">
              <div>
                <h2 id="live-queue-heading">Capture queue</h2>
                <p>Order: as extracted.</p>
              </div>
            </div>
            <ol className="queue">
              {units.map((unit) => (
                <li key={unit.id}>
                  <Link
                    href={
                      state === "rejected"
                        ? `/triage/reviews?state=rejected&unit=${unit.id}`
                        : `/triage/reviews?unit=${unit.id}`
                    }
                    aria-current={selected?.id === unit.id ? "true" : undefined}
                  >
                    <span className="queue-title">{unit.title}</span>
                    <span className="meta">
                      {UNIT_LABEL[unit.unitType]} · {projectName(unit.projectId) ?? "Unassigned"} ·{" "}
                      {state === "rejected" ? "Rejected" : "Proposed"}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      )}
    </main>
  );
}
