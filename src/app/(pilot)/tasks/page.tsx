import { Suspense } from "react";
import { Button, EmptyState, ErrorState, PageHeader, Tabs } from "@/components/v2";
import { selectWorkTasks } from "@/lib/v2/select-work";
import type { TaskReadiness } from "@/lib/v2/work-page-fixtures";
import "../work-pages.css";
import { FilterSelect } from "../projects/filter-select";
import { TaskDetail } from "./task-detail";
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

  const filters = (
    <>
      <Suspense fallback={<span className="v2-filter">Project All</span>}>
        <FilterSelect
          label="Project"
          name="project"
          value={params.project ?? "All"}
          options={[
            { value: "All", label: "All" },
            ...data.projects.map((p) => ({ value: p.id, label: p.name })),
          ]}
        />
      </Suspense>
      <Suspense fallback={<span className="v2-filter">Readiness Any</span>}>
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
      </Suspense>
    </>
  );

  if (demoState === "error") {
    return (
      <main>
        <PageHeader
          title="Tasks"
          description="Actions that come from units with an owner and a due date."
          actions={filters}
        />
        <ErrorState title="Tasks could not load" retryHref="/tasks">
          <p>The Work tasks view failed to load. Try again from the Projects page.</p>
        </ErrorState>
      </main>
    );
  }

  if (demoState === "empty") {
    return (
      <main>
        <PageHeader
          title="Tasks"
          description="Actions that come from units with an owner and a due date. 0 open · 0 overdue."
          actions={filters}
        />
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
      <PageHeader
        title="Tasks"
        description={`Actions that come from units with an owner and a due date. ${data.openCount} open · ${data.overdueCount} overdue.`}
        actions={filters}
      />

      <Tabs
        items={[
          { id: "mine", label: "Assigned to me", href: tabHref("mine"), count: data.counts.mine, active: tab === "mine" },
          { id: "open", label: "All open", href: tabHref("open"), count: data.counts.open, active: tab === "open" },
          {
            id: "unassigned",
            label: "Unassigned",
            href: tabHref("unassigned"),
            count: data.counts.unassigned,
            active: tab === "unassigned",
          },
          { id: "done", label: "Done", href: tabHref("done"), active: tab === "done" },
        ]}
      />

      {data.filtered.length === 0 ? (
        <EmptyState title="No tasks in this tab" action={<Button href="/tasks">Show assigned to me</Button>}>
          <p>Try another tab or clear the project and readiness filters.</p>
        </EmptyState>
      ) : (
        <div className="v2-tasks-layout">
          <TasksTable groups={data.groups} selectedId={data.selected?.id ?? null} queryBase={queryBase} />
          {data.selected ? <TaskDetail task={data.selected} /> : null}
        </div>
      )}
    </main>
  );
}
