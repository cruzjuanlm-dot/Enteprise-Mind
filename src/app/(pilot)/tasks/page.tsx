import { Suspense } from "react";
import { Button, EmptyState, ErrorState, PageHeader } from "@/components/v2";
import { selectWorkTasks } from "@/lib/v2/select-work";
import type { TaskReadiness } from "@/lib/v2/work-page-fixtures";
import "../work-pages.css";
import { FilterSelect } from "../projects/filter-select";
import { TasksTable } from "./tasks-table";

export const metadata = { title: "Tasks · Flux" };
export const dynamic = "force-dynamic";

type Search = {
  tab?: string;
  project?: string;
  readiness?: string;
  selected?: string;
  demo?: string;
};

function PlusIcon() {
  return (
    <svg className="v2-ic" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M8 3v10M3 8h10" />
    </svg>
  );
}

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const params = await searchParams;
  const tab =
    params.tab === "open"
      ? "open"
      : params.tab === "unassigned"
        ? "unassigned"
        : params.tab === "done"
          ? "done"
          : "mine";
  const demoState =
    params.demo === "empty" ? "empty" : params.demo === "error" ? "error" : "ok";

  const data = selectWorkTasks({
    tab,
    projectId: params.project ?? "All",
    readiness: (params.readiness as TaskReadiness | "Any" | undefined) ?? "Any",
    selectedId: params.selected ?? null,
    demoState,
  });

  const queryBase: Record<string, string> = { tab };
  if (params.project && params.project !== "All") queryBase.project = params.project;
  if (params.readiness && params.readiness !== "Any") queryBase.readiness = params.readiness;
  if (demoState !== "ok") queryBase.demo = demoState;

  const tabHref = (id: string) => {
    const next = new URLSearchParams(queryBase);
    next.set("tab", id);
    next.delete("selected");
    return `/tasks?${next.toString()}`;
  };

  const viewBar = (
    <>
      <span className="work-vb-sp" />
      <Suspense fallback={<span className="v2-filter">Filter</span>}>
        <span className="work-filter-wrap">
          <FilterSelect
            label="Project"
            name="project"
            value={params.project ?? "All"}
            options={[
              { value: "All", label: "All" },
              ...data.projects.map((p) => ({ value: p.id, label: p.name })),
            ]}
          />
          <FilterSelect
            label="Readiness"
            name="readiness"
            value={params.readiness ?? "Any"}
            options={[
              { value: "Any", label: "Any" },
              { value: "ready", label: "Ready to act" },
              { value: "owner_missing", label: "owner missing" },
              { value: "criteria_missing", label: "criteria missing" },
              { value: "blocked_oq", label: "Blocked by OQ" },
            ]}
          />
        </span>
      </Suspense>
    </>
  );

  const headerActions = (
    <Button variant="secondary">
      <PlusIcon />
      New task
    </Button>
  );

  const tabs = [
    { id: "mine", label: "Mine", href: tabHref("mine"), count: data.counts.mine, active: tab === "mine" },
    { id: "open", label: "All open", href: tabHref("open"), count: data.counts.open, active: tab === "open" },
    {
      id: "unassigned",
      label: "No owner",
      href: tabHref("unassigned"),
      count: data.counts.unassigned,
      active: tab === "unassigned",
    },
    { id: "done", label: "Done", href: tabHref("done"), active: tab === "done" },
  ];

  if (demoState === "error") {
    return (
      <main>
        <PageHeader title="Tasks" actions={headerActions} tabs={tabs} viewBar={viewBar} />
        <ErrorState title="Tasks could not load" retryHref="/tasks">
          <p>The Work tasks view failed to load. Try again from the Projects page.</p>
        </ErrorState>
      </main>
    );
  }

  if (demoState === "empty") {
    return (
      <main>
        <PageHeader title="Tasks" actions={headerActions} tabs={tabs} viewBar={viewBar} />
        <EmptyState title="No tasks yet" action={<Button href="/projects">Back to Projects</Button>}>
          <p>
            Assigned work across Hearthline projects will show here. Tasks are not counted in Waiting on you.
          </p>
        </EmptyState>
      </main>
    );
  }

  return (
    <main>
      <PageHeader title="Tasks" actions={headerActions} tabs={tabs} viewBar={viewBar} />

      {data.filtered.length === 0 ? (
        <EmptyState title="No tasks in this tab" action={<Button href="/tasks">Show Mine</Button>}>
          <p>Try another tab or clear the project and readiness filters.</p>
        </EmptyState>
      ) : (
        <TasksTable groups={data.groups} />
      )}
    </main>
  );
}
