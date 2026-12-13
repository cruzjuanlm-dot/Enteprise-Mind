import { Suspense } from "react";
import Link from "next/link";
import { Button, EmptyState, ErrorState, PageHeader } from "@/components/v2";
import { selectWorkProjects, type ProjectViewMode } from "@/lib/v2/select-work";
import type { ProjectStage } from "@/lib/v2/work-page-fixtures";
import "../work-pages.css";
import { FilterSelect } from "./filter-select";
import { ProjectsBoard } from "./projects-board";
import { ProjectsDetail } from "./projects-detail";
import { ProjectsList } from "./projects-list";

export const metadata = { title: "Projects · Flux" };
export const dynamic = "force-dynamic";

type Search = {
  view?: string;
  stage?: string;
  lead?: string;
  selected?: string;
  demo?: string;
};

function ListIcon() {
  return (
    <svg className="v2-ic" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
    </svg>
  );
}

function BoardIcon() {
  return (
    <svg className="v2-ic" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="7" height="18" rx="1.5" />
      <rect x="14" y="3" width="7" height="11" rx="1.5" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg className="v2-ic" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const view: ProjectViewMode = params.view === "board" ? "board" : "list";
  const demoState =
    params.demo === "empty" ? "empty" : params.demo === "error" ? "error" : "ok";

  const data = selectWorkProjects({
    view,
    stage: (params.stage as ProjectStage | "Any" | undefined) ?? "Any",
    lead: params.lead ?? "Any",
    selectedId: params.selected ?? null,
    demoState,
  });

  const queryBase: Record<string, string> = { view };
  if (params.stage && params.stage !== "Any") queryBase.stage = params.stage;
  if (params.lead && params.lead !== "Any") queryBase.lead = params.lead;
  if (demoState !== "ok") queryBase.demo = demoState;

  const listHref = `/projects?${new URLSearchParams({ ...queryBase, view: "list" }).toString()}`;
  const boardHref = `/projects?${new URLSearchParams({ ...queryBase, view: "board" }).toString()}`;

  const filterForm = (
    <>
      <Suspense fallback={<span className="v2-filter">Stage Any</span>}>
        <FilterSelect
          label="Stage"
          name="stage"
          value={params.stage ?? "Any"}
          options={[
            { value: "Any", label: "Any" },
            ...data.stages.map((stage) => ({ value: stage, label: stage })),
          ]}
        />
      </Suspense>
      <Suspense fallback={<span className="v2-filter">Lead Any</span>}>
        <FilterSelect
          label="Lead"
          name="lead"
          value={params.lead ?? "Any"}
          options={[
            { value: "Any", label: "Any" },
            ...data.leads.map((lead) => ({ value: lead, label: lead })),
          ]}
        />
      </Suspense>
      <span className="v2-seg" role="group" aria-label="Projects view">
        <Link href={listHref} className={view === "list" ? "on" : undefined}>
          <ListIcon />
          List
        </Link>
        <Link href={boardHref} className={view === "board" ? "on" : undefined}>
          <BoardIcon />
          Board
        </Link>
      </span>
      <Button variant="secondary">
        <PlusIcon />
        New project
      </Button>
    </>
  );

  if (demoState === "error") {
    return (
      <main>
        <PageHeader title="Projects" description={data.summary.workspaceBlurb} actions={filterForm} />
        <ErrorState title="Projects could not load" retryHref="/projects">
          <p>The Work projects view failed to load. Try again, or open the legacy overview.</p>
        </ErrorState>
      </main>
    );
  }

  if (demoState === "empty" || data.filtered.length === 0) {
    return (
      <main>
        <PageHeader
          title="Projects"
          description={`0 projects · 0 units · ${data.summary.workspaceBlurb}`}
          actions={filterForm}
        />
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
      <PageHeader
        title="Projects"
        description={`${data.summary.projectCount} projects · ${data.summary.unitCount} units · ${data.summary.workspaceBlurb}`}
        actions={filterForm}
      />

      {view === "list" ? (
        <>
          <div className="v2-strip" aria-label="Workspace summary">
            <div>
              <b>{data.summary.draftPrs}</b>
              <span>draft PRs to review</span>
              <Link href="/triage/reviews">Open reviews</Link>
            </div>
            <div>
              <b>{data.summary.conflicts}</b>
              <span>conflicts in triage</span>
              <Link href="/triage">Resolve</Link>
            </div>
            <div>
              <b>{data.summary.tasksDueThisWeek}</b>
              <span>tasks due this week</span>
              <Link href="/tasks">Tasks</Link>
            </div>
          </div>
          <ProjectsList projects={data.filtered} selectedId={data.selected?.id ?? null} queryBase={queryBase} />
          {data.selected ? <ProjectsDetail project={data.selected} /> : null}
        </>
      ) : (
        <ProjectsBoard columns={data.board} />
      )}
    </main>
  );
}
