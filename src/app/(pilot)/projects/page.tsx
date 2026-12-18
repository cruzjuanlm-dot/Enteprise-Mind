import { Suspense } from "react";
import Link from "next/link";
import { Button, EmptyState, ErrorState, PageHeader } from "@/components/v2";
import { selectWorkProjects, type ProjectScope, type ProjectViewMode } from "@/lib/v2/select-work";
import type { ProjectStage } from "@/lib/v2/work-page-fixtures";
import "../work-pages.css";
import { FilterSelect } from "./filter-select";
import { ProjectsBoard } from "./projects-board";
import { ProjectsList } from "./projects-list";
import { WaitingCards } from "./waiting-cards";

export const metadata = { title: "Projects · Flux" };
export const dynamic = "force-dynamic";

type Search = {
  view?: string;
  stage?: string;
  lead?: string;
  selected?: string;
  scope?: string;
  demo?: string;
};

function ListIcon() {
  return (
    <svg className="v2-ic" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.5M2.5 8h.5M2.5 12h.5" />
    </svg>
  );
}

function BoardIcon() {
  return (
    <svg className="v2-ic" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4">
      <rect x="2" y="2.5" width="3.5" height="11" rx="1" />
      <rect x="6.25" y="2.5" width="3.5" height="7" rx="1" />
      <rect x="10.5" y="2.5" width="3.5" height="9" rx="1" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg className="v2-ic" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M8 3v10M3 8h10" />
    </svg>
  );
}

function FilterIcon() {
  return (
    <svg className="v2-ic" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M2 4h12M4.5 8h7M7 12h2" />
    </svg>
  );
}

function ProjectsIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      <rect x="2" y="2" width="12" height="12" rx="1.5" />
      <path d="M6 2v12M10 2v7" />
    </svg>
  );
}

function buildQuery(base: Record<string, string>, patch: Record<string, string | null>): string {
  const next = new URLSearchParams(base);
  for (const [key, value] of Object.entries(patch)) {
    if (!value) next.delete(key);
    else next.set(key, value);
  }
  const qs = next.toString();
  return qs ? `/projects?${qs}` : "/projects";
}

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const view: ProjectViewMode = params.view === "board" ? "board" : "list";
  const resolvedScope: ProjectScope =
    params.scope === "active" || params.scope === "mine" ? params.scope : "all";
  const demoState =
    params.demo === "empty" ? "empty" : params.demo === "error" ? "error" : "ok";

  const data = selectWorkProjects({
    view,
    scope: resolvedScope,
    stage: (params.stage as ProjectStage | "Any" | undefined) ?? "Any",
    lead: params.lead ?? "Any",
    selectedId: params.selected ?? null,
    demoState,
  });

  const queryBase: Record<string, string> = { view };
  if (resolvedScope !== "all") queryBase.scope = resolvedScope;
  if (params.stage && params.stage !== "Any") queryBase.stage = params.stage;
  if (params.lead && params.lead !== "Any") queryBase.lead = params.lead;
  if (params.selected) queryBase.selected = params.selected;
  if (demoState !== "ok") queryBase.demo = demoState;

  const listHref = buildQuery(queryBase, { view: "list" });
  const boardHref = buildQuery(queryBase, { view: "board" });

  const viewBar = (
    <>
      <div className="v2-tabs work-vb-tabs" role="tablist" aria-label="Project scope">
        <Link href={buildQuery(queryBase, { scope: null })} className={resolvedScope === "all" ? "on" : undefined} role="tab" aria-selected={resolvedScope === "all"}>
          All projects
        </Link>
        <Link href={buildQuery(queryBase, { scope: "active" })} className={resolvedScope === "active" ? "on" : undefined} role="tab" aria-selected={resolvedScope === "active"}>
          Active
        </Link>
        <Link href={buildQuery(queryBase, { scope: "mine" })} className={resolvedScope === "mine" ? "on" : undefined} role="tab" aria-selected={resolvedScope === "mine"}>
          Mine
        </Link>
      </div>
      <span className="work-vb-sp" />
      <Suspense fallback={<span className="v2-filter">Filter</span>}>
        <span className="work-filter-wrap" title="Filter">
          <FilterIcon />
          <FilterSelect
            label="Stage"
            name="stage"
            value={params.stage ?? "Any"}
            options={[
              { value: "Any", label: "Any" },
              ...data.stages.map((stage) => ({
                value: stage,
                label: stage === "Proposed" ? "Planned" : stage,
              })),
            ]}
          />
          <FilterSelect
            label="Lead"
            name="lead"
            value={params.lead ?? "Any"}
            options={[
              { value: "Any", label: "Any" },
              ...data.leads.map((lead) => ({ value: lead, label: lead })),
            ]}
          />
        </span>
      </Suspense>
      <div className="v2-tabs work-vb-tabs" role="tablist" aria-label="Projects view">
        <Link href={listHref} className={view === "list" ? "on" : undefined} role="tab" aria-selected={view === "list"}>
          <ListIcon />
          List
        </Link>
        <Link href={boardHref} className={view === "board" ? "on" : undefined} role="tab" aria-selected={view === "board"}>
          <BoardIcon />
          Board
        </Link>
      </div>
    </>
  );

  const headerActions = (
    <Button variant="secondary">
      <PlusIcon />
      New project
    </Button>
  );

  if (demoState === "error") {
    return (
      <main>
        <PageHeader title="Projects" actions={headerActions} viewBar={viewBar} />
        <ErrorState title="Projects could not load" retryHref="/projects">
          <p>The Work projects view failed to load. Try again, or open the legacy overview.</p>
        </ErrorState>
      </main>
    );
  }

  if (demoState === "empty") {
    return (
      <main>
        <PageHeader title="Projects" actions={headerActions} viewBar={viewBar} />
        <EmptyState
          title="Start your first project"
          icon={<ProjectsIcon />}
          action={
            <>
              <Button variant="primary">
                <PlusIcon />
                New project
              </Button>
              <Button variant="secondary">Import from a project file</Button>
            </>
          }
        >
          <p>
            A project collects what your team decides in meetings: decisions, rules, requirements and open
            questions, each traced back to who said it.
          </p>
          <ol className="work-empty-steps">
            <li>
              <span className="work-empty-n">1</span>
              <span>
                <b>Capture a meeting</b>
                <span className="v2-muted">Send the meeting bot or drop a transcript.</span>
              </span>
            </li>
            <li>
              <span className="work-empty-n">2</span>
              <span>
                <b>Review the proposals</b>
                <span className="v2-muted">Approve what Flux heard so the team can rely on it.</span>
              </span>
            </li>
            <li>
              <span className="work-empty-n">3</span>
              <span>
                <b>Confirm the units</b>
                <span className="v2-muted">Confirmed units become the shared context for this project.</span>
              </span>
            </li>
          </ol>
        </EmptyState>
      </main>
    );
  }

  if (data.filtered.length === 0) {
    return (
      <main>
        <PageHeader title="Projects" actions={headerActions} viewBar={viewBar} />
        <EmptyState title="No projects match" action={<Button href="/projects">Clear filters</Button>}>
          <p>
            There are no Hearthline / Kilnwatch projects for this filter. Clear filters to see the demo workspace
            again.
          </p>
        </EmptyState>
      </main>
    );
  }

  return (
    <main>
      <PageHeader title="Projects" actions={headerActions} viewBar={viewBar} />

      {view === "list" ? (
        <>
          <WaitingCards cards={data.waiting} />
          <ProjectsList groups={data.groups} selectedId={data.selected?.id ?? null} />
        </>
      ) : (
        <ProjectsBoard columns={data.board} />
      )}
    </main>
  );
}
