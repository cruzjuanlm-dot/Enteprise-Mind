"use client";

import Link from "next/link";
import { useMemo, useState, type CSSProperties } from "react";
import {
  boardColumnsByValueStage,
  DEFAULT_DISPLAY,
  DEFAULT_FILTER,
  filterFluxProjects,
  groupFluxProjectsByStatus,
  listFluxOwners,
  statusIconForProject,
  TIMELINE_MONTHS,
  type FluxProject,
  type ProjectStatus,
  type ProjectsDisplayOptions,
  type ProjectsFilterState,
  type ProjectsViewMode,
  type ValueStage,
} from "@/lib/v2/projects-flux";
import { FluxStatusIcon } from "./flux-status-icon";

function ProjectsIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      <rect x="2" y="2" width="12" height="12" rx="1.5" />
      <path d="M6 2v12M10 2v7" />
    </svg>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg className={`fx-chev${open ? " is-open" : ""}`} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M4 2.5 8 6 4 9.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Progress({ value }: { value: number }) {
  return (
    <div className="fx-progress" aria-hidden="true">
      <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

function KuChips({ ids, hidden }: { ids: string[]; hidden?: boolean }) {
  if (hidden || ids.length === 0) return <span className="fx-mcp-label">—</span>;
  return (
    <div className="fx-kus">
      {ids.map((id) => (
        <Link key={id} href="/knowledge-units" className={`fx-ku${id === "DEC-019" ? " is-proposed" : ""}`}>
          {id}
        </Link>
      ))}
    </div>
  );
}

function OwnerCell({ initials, name }: { initials: string; name: string }) {
  return (
    <span className="fx-owner">
      <span className="fx-av" aria-hidden="true">
        {initials}
      </span>
      <span>
        {initials} {name}
      </span>
    </span>
  );
}

function stageBullet(stage: ValueStage | string) {
  return (
    <span className="fx-stage-line">
      <span className="fx-stage-dot" />
      {stage}
    </span>
  );
}

function monthRangeStyle(startMonth: number, endMonth: number): CSSProperties {
  const start = Math.max(0, Math.min(4, startMonth));
  const end = Math.max(start, Math.min(4, endMonth));
  const left = (start / 5) * 100;
  const width = ((end - start + 1) / 5) * 100;
  return { left: `${left}%`, width: `calc(${width}% - 6px)` };
}

export function ProjectsWorkspace({ projects: initial }: { projects: FluxProject[] }) {
  const [projects, setProjects] = useState(initial);
  const [view, setView] = useState<ProjectsViewMode>("list");
  const [filter, setFilter] = useState<ProjectsFilterState>(DEFAULT_FILTER);
  const [display, setDisplay] = useState<ProjectsDisplayOptions>(DEFAULT_DISPLAY);
  const [filterOpen, setFilterOpen] = useState(false);
  const [displayOpen, setDisplayOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newOutcome, setNewOutcome] = useState("");
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    Active: true,
    Planned: true,
    Completed: false,
    "At Risk": true,
  });
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>(() => {
    const first = initial.find((p) => p.status === "Active");
    return first ? { [first.id]: true } : {};
  });
  const [expandedMilestones, setExpandedMilestones] = useState<Record<string, boolean>>({});

  const owners = useMemo(() => listFluxOwners(projects), [projects]);
  const filtered = useMemo(() => filterFluxProjects(projects, filter), [projects, filter]);
  const groups = useMemo(() => groupFluxProjectsByStatus(filtered), [filtered]);
  const board = useMemo(() => boardColumnsByValueStage(filtered), [filtered]);

  function toggleSection(status: string) {
    setExpandedSections((prev) => ({ ...prev, [status]: !prev[status] }));
  }

  function toggleProject(id: string) {
    setExpandedProjects((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleMilestone(id: string) {
    setExpandedMilestones((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function addProject() {
    const name = newName.trim();
    if (!name) return;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "new-project";
    const id = `${slug}-${Date.now().toString(36)}`;
    const project: FluxProject = {
      id,
      slug,
      name,
      status: "Planned",
      valueStage: "Scoped",
      valueOutcome: newOutcome.trim() || "Scoped · value outcome TBD",
      valueHeadline: newOutcome.trim() || "Value outcome TBD",
      valueSubline: "Added in-session — not persisted",
      progress: 0,
      owner: { initials: "AR", name: "Ana Ruiz" },
      due: "TBD",
      targetLabel: "Target TBD",
      kuIds: [],
      ontologyGapCount: 0,
      milestones: [],
      governingKus: [],
      proposal: null,
      activity: [],
      startMonth: 4,
      endMonth: 4,
    };
    setProjects((prev) => [project, ...prev]);
    setNewName("");
    setNewOutcome("");
    setNewOpen(false);
    setExpandedSections((prev) => ({ ...prev, Planned: true }));
  }

  return (
    <div className="fx-page">
      <div className="fx-header">
        <div className="fx-header-left">
          <h1 className="fx-header-title">
            <ProjectsIcon />
            Projects
          </h1>
          <div className="fx-seg" role="tablist" aria-label="Projects view">
            {(["list", "board", "timeline"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={view === mode}
                onClick={() => setView(mode)}
              >
                {mode === "list" ? "List" : mode === "board" ? "Board" : "Timeline"}
              </button>
            ))}
          </div>
        </div>
        <div className="fx-header-right">
          <div className="fx-popover-wrap">
            <button type="button" className="fx-btn" onClick={() => { setFilterOpen((v) => !v); setDisplayOpen(false); }}>
              Filter
            </button>
            {filterOpen ? (
              <div className="fx-popover" role="dialog" aria-label="Filter projects">
                <label>
                  Status
                  <select
                    value={filter.status}
                    onChange={(e) => setFilter((f) => ({ ...f, status: e.target.value as ProjectStatus | "Any" }))}
                  >
                    <option value="Any">Any</option>
                    <option value="Active">Active</option>
                    <option value="Planned">Planned</option>
                    <option value="At Risk">At Risk</option>
                    <option value="Completed">Completed</option>
                  </select>
                </label>
                <label>
                  Owner
                  <select
                    value={filter.owner}
                    onChange={(e) => setFilter((f) => ({ ...f, owner: e.target.value }))}
                  >
                    <option value="Any">Any</option>
                    {owners.map((owner) => (
                      <option key={owner} value={owner}>
                        {owner}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Ontology gap
                  <select
                    value={filter.ontologyGap}
                    onChange={(e) =>
                      setFilter((f) => ({
                        ...f,
                        ontologyGap: e.target.value as ProjectsFilterState["ontologyGap"],
                      }))
                    }
                  >
                    <option value="Any">Any</option>
                    <option value="Has gap">Has gap</option>
                    <option value="No gap">No gap</option>
                  </select>
                </label>
              </div>
            ) : null}
          </div>
          <div className="fx-popover-wrap">
            <button type="button" className="fx-btn" onClick={() => { setDisplayOpen((v) => !v); setFilterOpen(false); }}>
              Display
            </button>
            {displayOpen ? (
              <div className="fx-popover" role="dialog" aria-label="Display options">
                <label className="fx-check">
                  <input
                    type="checkbox"
                    checked={display.showGoverningKus}
                    onChange={(e) => setDisplay((d) => ({ ...d, showGoverningKus: e.target.checked }))}
                  />
                  Governing KUs
                </label>
                <label className="fx-check">
                  <input
                    type="checkbox"
                    checked={display.showValueOutcomes}
                    onChange={(e) => setDisplay((d) => ({ ...d, showValueOutcomes: e.target.checked }))}
                  />
                  Value outcomes
                </label>
                <label className="fx-check">
                  <input
                    type="checkbox"
                    checked={display.showCompletedTasks}
                    onChange={(e) => setDisplay((d) => ({ ...d, showCompletedTasks: e.target.checked }))}
                  />
                  Completed tasks
                </label>
              </div>
            ) : null}
          </div>
          <button type="button" className="fx-btn fx-btn-primary" onClick={() => setNewOpen(true)}>
            + New project
          </button>
        </div>
      </div>

      {view === "list" ? (
        <div className="fx-table" data-testid="projects-list">
          <div className="fx-colh" aria-hidden="true">
            <span>Project / Milestone / Task</span>
            <span>Value outcome</span>
            <span>Governing KUs</span>
            <span>Owner</span>
            <span style={{ textAlign: "right" }}>Due</span>
          </div>
          {groups.map((group) => {
            const open = expandedSections[group.status] ?? true;
            return (
              <section key={group.status} className="fx-section">
                <button type="button" className="fx-section-h" onClick={() => toggleSection(group.status)}>
                  <Chevron open={open} />
                  <span>{group.label}</span>
                  <span className="fx-count">{group.projects.length}</span>
                </button>
                {open
                  ? group.projects.map((project) => {
                      const projectOpen = expandedProjects[project.id] ?? false;
                      return (
                        <div key={project.id}>
                          <div className="fx-row">
                            <div className={`fx-tree fx-indent-0`}>
                              <button
                                type="button"
                                className="fx-toggle"
                                aria-label={projectOpen ? "Collapse project" : "Expand project"}
                                onClick={() => toggleProject(project.id)}
                              >
                                <Chevron open={projectOpen} />
                              </button>
                              <FluxStatusIcon status={statusIconForProject(project)} />
                              <div className="fx-title-block">
                                <div className="fx-title">
                                  <Link href={`/projects/${encodeURIComponent(project.id)}`}>{project.name}</Link>
                                </div>
                              </div>
                            </div>
                            <div className="fx-value-col">
                              {display.showValueOutcomes ? (
                                <span className="fx-value-text">{project.valueOutcome}</span>
                              ) : null}
                              {stageBullet(project.valueStage)}
                              <Progress value={project.progress} />
                            </div>
                            <KuChips ids={project.kuIds} hidden={!display.showGoverningKus} />
                            <OwnerCell initials={project.owner.initials} name={project.owner.name} />
                            <span className="fx-due">{project.due}</span>
                          </div>
                          {projectOpen
                            ? project.milestones.map((milestone) => {
                                const msOpen = expandedMilestones[milestone.id] ?? milestone.status === "at_risk";
                                const tasks = display.showCompletedTasks
                                  ? milestone.tasks
                                  : milestone.tasks.filter((t) => !(t.done || t.status === "done"));
                                return (
                                  <div key={milestone.id}>
                                    <div className="fx-row is-milestone">
                                      <div className="fx-tree fx-indent-1">
                                        <button
                                          type="button"
                                          className="fx-toggle"
                                          aria-label={msOpen ? "Collapse milestone" : "Expand milestone"}
                                          onClick={() => toggleMilestone(milestone.id)}
                                        >
                                          <Chevron open={msOpen} />
                                        </button>
                                        <FluxStatusIcon status={milestone.status} />
                                        <div className="fx-title-block">
                                          <div className="fx-title fx-title-muted">
                                            {milestone.code} · {milestone.title}
                                            <span className="fx-frac">
                                              {milestone.doneCount}/{milestone.totalCount}
                                            </span>
                                          </div>
                                          {milestone.ontologyGap ? (
                                            <div className="fx-gap-line">⚠ {milestone.ontologyGap}</div>
                                          ) : null}
                                        </div>
                                      </div>
                                      <div className="fx-value-col">
                                        {display.showValueOutcomes ? (
                                          <span className="fx-value-text">{milestone.valueUnlock}</span>
                                        ) : null}
                                        {stageBullet(milestone.stage)}
                                        <Progress value={milestone.progress} />
                                      </div>
                                      <KuChips ids={milestone.kuIds} hidden={!display.showGoverningKus} />
                                      <OwnerCell initials={milestone.owner.initials} name={milestone.owner.name} />
                                      <span className="fx-due">{milestone.due}</span>
                                    </div>
                                    {msOpen
                                      ? tasks.map((task) => (
                                          <div key={task.id} className="fx-row is-task">
                                            <div className="fx-tree fx-indent-2">
                                              <span className="fx-toggle-spacer" />
                                              <FluxStatusIcon status={task.status} />
                                              <div className="fx-title-block">
                                                <div className="fx-title fx-title-muted">{task.title}</div>
                                              </div>
                                            </div>
                                            <div className="fx-value-col">
                                              {task.blockedGap ? (
                                                <span className="fx-badge-amber">⚠ {task.blockedGap}</span>
                                              ) : display.showValueOutcomes ? (
                                                <span className="fx-value-text">—</span>
                                              ) : null}
                                              {task.proposalCount ? (
                                                <span className="fx-pill">{task.proposalCount} proposal</span>
                                              ) : null}
                                              {task.mcpLabel ? (
                                                <span className="fx-mcp-label">{task.mcpLabel}</span>
                                              ) : null}
                                            </div>
                                            <KuChips ids={task.kuIds} hidden={!display.showGoverningKus} />
                                            <OwnerCell initials={task.owner.initials} name={task.owner.name} />
                                            <span className="fx-due">{task.due}</span>
                                          </div>
                                        ))
                                      : null}
                                  </div>
                                );
                              })
                            : null}
                        </div>
                      );
                    })
                  : null}
              </section>
            );
          })}
        </div>
      ) : null}

      {view === "board" ? (
        <div className="fx-board" data-testid="projects-board" role="list" aria-label="Projects board">
          {board.map((column) => (
            <section key={column.id} className="fx-board-col" role="listitem" aria-label={`${column.label} column`}>
              <div className="fx-board-col-h">
                <span>{column.label}</span>
                <span className="fx-count">{column.projects.length}</span>
              </div>
              {column.projects.map((project) => (
                <Link
                  key={project.id}
                  href={`/projects/${encodeURIComponent(project.id)}`}
                  className="fx-bcard"
                >
                  <div className="fx-bcard-title">{project.name}</div>
                  {display.showValueOutcomes ? (
                    <div className="fx-value-text">{project.valueOutcome}</div>
                  ) : null}
                  <Progress value={project.progress} />
                  <KuChips ids={project.kuIds} hidden={!display.showGoverningKus} />
                  {project.ontologyGapCount > 0 ? (
                    <div className="fx-gap-line" style={{ marginTop: 6 }}>
                      ⚠ {project.ontologyGapCount} ontology gap
                    </div>
                  ) : null}
                  <div className="fx-bcard-foot">
                    <OwnerCell initials={project.owner.initials} name={project.owner.name} />
                    <span className="fx-due">{project.due}</span>
                  </div>
                </Link>
              ))}
            </section>
          ))}
        </div>
      ) : null}

      {view === "timeline" ? (
        <div className="fx-timeline" data-testid="projects-timeline" aria-label="Projects timeline">
          <div className="fx-tl-grid">
            <div className="fx-tl-head">
              <div className="fx-tl-label">Project / Milestone</div>
              <div className="fx-tl-months">
                {TIMELINE_MONTHS.map((month) => (
                  <span key={month}>{month}</span>
                ))}
              </div>
            </div>
            {filtered.map((project) => (
              <div key={project.id} className="fx-tl-row">
                <div className="fx-tl-label">
                  <Link href={`/projects/${encodeURIComponent(project.id)}`}>{project.name}</Link>
                </div>
                <div className="fx-tl-track">
                  <div className="fx-tl-today" style={{ left: "18%" }} title="Today" />
                  <Link
                    href={`/projects/${encodeURIComponent(project.id)}`}
                    className={`fx-tl-bar${project.status === "Completed" ? " is-done" : ""}${
                      project.ontologyGapCount > 0 ? " is-risk" : ""
                    }`}
                    style={monthRangeStyle(project.startMonth, project.endMonth)}
                    title={project.name}
                  />
                  <span className="fx-tl-due" style={{ left: `${((project.endMonth + 0.85) / 5) * 100}%` }} />
                </div>
                {project.milestones.map((milestone) => (
                  <div key={milestone.id} className="fx-tl-row">
                    <div className="fx-tl-label is-ms">
                      {milestone.code} · {milestone.title}
                    </div>
                    <div className="fx-tl-track">
                      <div className="fx-tl-today" style={{ left: "18%" }} />
                      <Link
                        href={`/projects/${encodeURIComponent(project.id)}`}
                        className={`fx-tl-bar is-ms${milestone.status === "done" ? " is-done" : ""}${
                          milestone.status === "at_risk" ? " is-risk" : ""
                        }`}
                        style={monthRangeStyle(milestone.startMonth, milestone.endMonth)}
                        title={milestone.title}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {newOpen ? (
        <div className="fx-modal-backdrop" role="presentation" onClick={() => setNewOpen(false)}>
          <div
            className="fx-modal"
            role="dialog"
            aria-label="New project"
            onClick={(event) => event.stopPropagation()}
          >
            <h2>New project</h2>
            <label>
              Name
              <input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Edge Observability"
                autoFocus
              />
            </label>
            <label>
              Value outcome
              <textarea
                value={newOutcome}
                onChange={(e) => setNewOutcome(e.target.value)}
                rows={3}
                placeholder="What value does this unlock?"
              />
            </label>
            <div className="fx-modal-actions">
              <button type="button" className="fx-btn" onClick={() => setNewOpen(false)}>
                Cancel
              </button>
              <button type="button" className="fx-btn fx-btn-primary" onClick={addProject}>
                Add project
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
