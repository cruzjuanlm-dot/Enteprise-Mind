"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  countProjectTasks,
  countVerifiedKus,
  deliveryLabel,
  statusIconForProject,
  TIMELINE_MONTHS,
  type FluxMilestone,
  type FluxProject,
  type FluxTask,
  type ValueStage,
} from "@/lib/v2/projects-flux";
import { FluxStatusIcon } from "./flux-status-icon";

type DetailTab = "milestones" | "board" | "timeline";
type ProposalState = "open" | "accepted" | "dismissed";

const VALUE_STEPS: ValueStage[] = ["Scoped", "Validating", "Delivering", "Realized"];

function Progress({ value }: { value: number }) {
  return (
    <div className="fx-progress" aria-hidden="true">
      <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

function monthRangeStyle(startMonth: number, endMonth: number) {
  const start = Math.max(0, Math.min(4, startMonth));
  const end = Math.max(start, Math.min(4, endMonth));
  return {
    left: `${(start / 5) * 100}%`,
    width: `calc(${((end - start + 1) / 5) * 100}% - 6px)`,
  };
}

function cloneProject(project: FluxProject): FluxProject {
  return structuredClone(project);
}

export function ProjectDetailWorkspace({ project: initial }: { project: FluxProject }) {
  const [project, setProject] = useState(() => cloneProject(initial));
  const [tab, setTab] = useState<DetailTab>("milestones");
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showAllKus, setShowAllKus] = useState(false);
  const [proposalState, setProposalState] = useState<ProposalState>(initial.proposal ? "open" : "dismissed");
  const [undo, setUndo] = useState<{ state: ProposalState; gapCount: number } | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    for (const milestone of initial.milestones) {
      map[milestone.id] = milestone.status === "at_risk" || milestone.code === "M2";
    }
    if (!Object.values(map).some(Boolean) && initial.milestones[0]) {
      map[initial.milestones[0].id] = true;
    }
    return map;
  });
  const [addingFor, setAddingFor] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState("");

  const taskCounts = useMemo(() => countProjectTasks(project), [project]);
  const kuCounts = useMemo(() => countVerifiedKus(project), [project]);
  const visibleKus = showAllKus ? project.governingKus : project.governingKus.slice(0, 4);
  const hiddenKuCount = Math.max(0, project.governingKus.length - 4);
  const gapActive = project.ontologyGapCount > 0 && proposalState !== "accepted";

  async function share() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  function toggleTask(milestoneId: string, taskId: string) {
    setProject((prev) => {
      const next = cloneProject(prev);
      const milestone = next.milestones.find((m) => m.id === milestoneId);
      const task = milestone?.tasks.find((t) => t.id === taskId);
      if (!task || !milestone) return prev;
      const done = !(task.done || task.status === "done");
      task.done = done;
      task.status = done ? "done" : "todo";
      milestone.doneCount = milestone.tasks.filter((t) => t.done || t.status === "done").length;
      milestone.progress = Math.round((milestone.doneCount / Math.max(1, milestone.totalCount)) * 100);
      const all = countProjectTasks(next);
      next.progress = Math.round((all.done / Math.max(1, all.total)) * 100);
      return next;
    });
  }

  function addTask(milestoneId: string) {
    const title = newTaskTitle.trim();
    if (!title) return;
    setProject((prev) => {
      const next = cloneProject(prev);
      const milestone = next.milestones.find((m) => m.id === milestoneId);
      if (!milestone) return prev;
      const task: FluxTask = {
        id: `local-${Date.now().toString(36)}`,
        title,
        status: "todo",
        owner: milestone.owner,
        due: milestone.due,
        kuIds: milestone.kuIds.slice(0, 1),
      };
      milestone.tasks.push(task);
      milestone.totalCount += 1;
      milestone.progress = Math.round((milestone.doneCount / Math.max(1, milestone.totalCount)) * 100);
      return next;
    });
    setNewTaskTitle("");
    setAddingFor(null);
  }

  function acceptProposal() {
    if (!project.proposal) return;
    setUndo({ state: proposalState, gapCount: project.ontologyGapCount });
    setProposalState("accepted");
    setProject((prev) => {
      const next = cloneProject(prev);
      next.ontologyGapCount = 0;
      const gapKu = next.governingKus.find((ku) => ku.status === "proposed" || ku.status === "gap");
      if (gapKu) gapKu.status = "verified";
      for (const milestone of next.milestones) {
        if (milestone.ontologyGap) delete milestone.ontologyGap;
        for (const task of milestone.tasks) {
          if (task.blockedGap) {
            delete task.blockedGap;
            delete task.proposalCount;
            if (task.status === "at_risk") task.status = "todo";
          }
        }
        if (milestone.status === "at_risk") milestone.status = "delivering";
      }
      next.proposal = null;
      return next;
    });
  }

  function dismissProposal() {
    setUndo({ state: proposalState, gapCount: project.ontologyGapCount });
    setProposalState("dismissed");
  }

  function undoProposalAction() {
    if (!undo || !initial.proposal) return;
    setProposalState(undo.state);
    setProject((prev) => {
      const next = cloneProject(initial);
      // preserve task done toggles / added tasks from current state where possible
      next.milestones = prev.milestones.map((m) => {
        const original = initial.milestones.find((x) => x.id === m.id);
        return original
          ? {
              ...structuredClone(original),
              tasks: m.tasks,
              doneCount: m.tasks.filter((t) => t.done || t.status === "done").length,
              totalCount: m.tasks.length,
              progress: Math.round(
                (m.tasks.filter((t) => t.done || t.status === "done").length / Math.max(1, m.tasks.length)) * 100,
              ),
            }
          : m;
      });
      next.ontologyGapCount = undo.gapCount;
      next.proposal = structuredClone(initial.proposal);
      return next;
    });
    setUndo(null);
  }

  function renderMilestone(milestone: FluxMilestone) {
    const open = expanded[milestone.id] ?? false;
    return (
      <div key={milestone.id} className="fx-ms-card">
        <button
          type="button"
          className="fx-ms-h"
          onClick={() => setExpanded((prev) => ({ ...prev, [milestone.id]: !open }))}
        >
          <FluxStatusIcon status={milestone.status} />
          <div className="fx-ms-h-main">
            <div className="fx-ms-title">
              {milestone.code} {milestone.title}{" "}
              <span className="fx-frac">
                {milestone.status === "done" ? "Done" : milestone.status === "at_risk" ? "At Risk" : milestone.status === "planned" ? "Queued" : "In progress"}{" "}
                {milestone.doneCount}/{milestone.totalCount} tasks
              </span>
            </div>
            <div className="fx-ms-meta">{milestone.valueUnlock}</div>
          </div>
          <div className="fx-ms-right">
            {milestone.kuIds.map((id) => (
              <Link key={id} href="/ontology" className={`fx-ku${id === "DEC-019" ? " is-proposed" : ""}`}>
                {id}
              </Link>
            ))}
          </div>
        </button>
        {open ? (
          <>
            {milestone.tasks.map((task) => (
              <div key={task.id} className="fx-task-row">
                <FluxStatusIcon
                  status={task.done || task.status === "done" ? "done" : task.status}
                  interactive
                  onClick={() => toggleTask(milestone.id, task.id)}
                  title="Toggle task done"
                />
                <div>
                  <div className="fx-task-title">{task.title}</div>
                  {task.blockedGap && gapActive ? (
                    <div className="fx-gap-line" style={{ marginTop: 4 }}>
                      ⚠ Blocked by knowledge gap: {task.blockedGap}
                      {task.proposalCount ? (
                        <>
                          {" · "}
                          <span className="fx-pill">{task.proposalCount} proposal</span>
                        </>
                      ) : null}
                      {task.mcpLabel ? (
                        <>
                          {" · "}
                          <span className="fx-mcp-label">
                            {task.mcpLabel}
                            {task.mcpAge ? ` · ${task.mcpAge}` : ""}
                          </span>
                        </>
                      ) : null}
                    </div>
                  ) : null}
                </div>
                <div className="fx-kus">
                  {task.kuIds.map((id) => (
                    <Link key={id} href="/knowledge-units" className="fx-ku">
                      {id}
                    </Link>
                  ))}
                </div>
                <span className="fx-owner">
                  <span className="fx-av">{task.owner.initials}</span>
                  {task.owner.name}
                </span>
                <span className="fx-due">{task.due}</span>
              </div>
            ))}
            {addingFor === milestone.id ? (
              <div className="fx-add-task-form">
                <input
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Task title"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter") addTask(milestone.id);
                    if (e.key === "Escape") setAddingFor(null);
                  }}
                />
                <button type="button" className="fx-btn fx-btn-primary" onClick={() => addTask(milestone.id)}>
                  Add
                </button>
                <button type="button" className="fx-btn" onClick={() => setAddingFor(null)}>
                  Cancel
                </button>
              </div>
            ) : (
              <button type="button" className="fx-add-task" onClick={() => setAddingFor(milestone.id)}>
                + Add task
              </button>
            )}
          </>
        ) : null}
      </div>
    );
  }

  const activeStepIndex = VALUE_STEPS.indexOf(project.valueStage);

  return (
    <div className="fx-page" data-testid="projects-detail">
      <div className="fx-detail-top">
        <nav className="fx-crumb" aria-label="Breadcrumb">
          <Link href="/projects">Projects</Link>
          <span>/</span>
          <b>{project.name}</b>
        </nav>
        <div className="fx-detail-actions">
          {copied ? <span className="fx-copied">Link copied</span> : null}
          <button type="button" className="fx-btn" onClick={share}>
            Share
          </button>
          <button type="button" className="fx-btn" aria-label="More actions" onClick={() => setMenuOpen((v) => !v)}>
            •••
          </button>
          {menuOpen ? (
            <div className="fx-menu" role="menu">
              <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); void share(); }}>
                Copy link
              </button>
              <button type="button" role="menuitem" onClick={() => setMenuOpen(false)}>
                Duplicate (demo)
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <div className="fx-detail-h">
        <FluxStatusIcon status={statusIconForProject(project)} />
        <h1>{project.name}</h1>
      </div>
      <p className="fx-meta">
        {deliveryLabel(project)} | {project.owner.initials} {project.owner.name} | {project.targetLabel} |{" "}
        {project.milestones.length} milestones · {taskCounts.total} tasks
      </p>

      <section className="fx-contract" aria-label="Value contract">
        <div className="fx-contract-col">
          <div className="fx-contract-label">Target value outcome</div>
          <p className="fx-contract-headline">{project.valueHeadline}</p>
          <p className="fx-contract-sub">{project.valueSubline}</p>
        </div>
        <div className="fx-contract-col">
          <div className="fx-contract-label">Value stage</div>
          <div className="fx-stepper">
            {VALUE_STEPS.map((step, index) => {
              const isActive = step === project.valueStage;
              const isDone = index < activeStepIndex;
              return (
                <span key={step} className={`fx-step${isActive ? " is-active" : ""}${isDone ? " is-done" : ""}`}>
                  <span className="fx-step-dot" />
                  {step}
                </span>
              );
            })}
          </div>
        </div>
        <div className="fx-contract-col">
          <div className="fx-contract-label">Delivery vs. knowledge readiness</div>
          <p className="fx-contract-headline">
            {taskCounts.done} of {taskCounts.total} tasks done · {kuCounts.verified} of {kuCounts.total} governing KUs
            verified
          </p>
          {gapActive ? (
            <div className="fx-amber-callout">
              1 knowledge gap blocking {project.proposal?.blocks?.split("·")[0]?.trim() || "delivery"}
            </div>
          ) : null}
        </div>
      </section>

      <div className="fx-split">
        <section className="fx-panel" aria-label="Execution">
          <div className="fx-subtabs" role="tablist" aria-label="Project execution views">
            <button type="button" role="tab" aria-selected={tab === "milestones"} onClick={() => setTab("milestones")}>
              Milestones & Tasks
            </button>
            <button type="button" role="tab" aria-selected={tab === "board"} onClick={() => setTab("board")}>
              Board
            </button>
            <button type="button" role="tab" aria-selected={tab === "timeline"} onClick={() => setTab("timeline")}>
              Timeline
            </button>
            <span className="fx-done-count">
              {taskCounts.done} of {taskCounts.total} tasks done
            </span>
          </div>

          {tab === "milestones" ? project.milestones.map(renderMilestone) : null}

          {tab === "board" ? (
            <div className="fx-board" data-testid="project-detail-board">
              {VALUE_STEPS.map((stage) => {
                const items = project.milestones.filter((m) => m.stage === stage);
                return (
                  <section key={stage} className="fx-board-col">
                    <div className="fx-board-col-h">
                      <span>{stage}</span>
                      <span className="fx-count">{items.length}</span>
                    </div>
                    {items.map((milestone) => (
                      <div key={milestone.id} className="fx-bcard">
                        <div className="fx-bcard-title">
                          {milestone.code} · {milestone.title}
                        </div>
                        <div className="fx-value-text">{milestone.valueUnlock}</div>
                        <Progress value={milestone.progress} />
                        <div className="fx-bcard-foot">
                          <span className="fx-frac">
                            {milestone.doneCount}/{milestone.totalCount}
                          </span>
                          <span className="fx-due">{milestone.due}</span>
                        </div>
                      </div>
                    ))}
                  </section>
                );
              })}
            </div>
          ) : null}

          {tab === "timeline" ? (
            <div className="fx-timeline" data-testid="project-detail-timeline">
              <div className="fx-tl-grid">
                <div className="fx-tl-head">
                  <div className="fx-tl-label">Milestone</div>
                  <div className="fx-tl-months">
                    {TIMELINE_MONTHS.map((month) => (
                      <span key={month}>{month}</span>
                    ))}
                  </div>
                </div>
                {project.milestones.map((milestone) => (
                  <div key={milestone.id} className="fx-tl-row">
                    <div className="fx-tl-label">
                      {milestone.code} · {milestone.title}
                    </div>
                    <div className="fx-tl-track">
                      <div className="fx-tl-today" style={{ left: "18%" }} />
                      <div
                        className={`fx-tl-bar is-ms${milestone.status === "done" ? " is-done" : ""}${
                          milestone.status === "at_risk" ? " is-risk" : ""
                        }`}
                        style={monthRangeStyle(milestone.startMonth, milestone.endMonth)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        <aside className="fx-panel" aria-label="Knowledge and MCP context">
          <h2 className="fx-rail-h">
            Governing Knowledge Units
            <span className="fx-count" style={{ fontWeight: 500, color: "#6B7280" }}>
              {project.governingKus.length}
            </span>
            <Link href="/ontology">Open in Ontology</Link>
          </h2>
          {visibleKus.map((ku) => (
            <Link key={ku.id} href="/knowledge-units" className="fx-ku-row">
              <span className={`fx-ku${ku.status !== "verified" ? " is-proposed" : ""}`}>{ku.id}</span>
              <span>
                <span className="fx-ku-title">{ku.title}</span>
                <div className="fx-ku-status">
                  {ku.status === "verified" ? "✓ Verified" : "◐ Proposed via MCP"}
                </div>
                {ku.milestones?.length ? (
                  <div className="fx-ku-ms">
                    {ku.milestones.map((m) => (
                      <span key={m}>{m}</span>
                    ))}
                  </div>
                ) : null}
              </span>
            </Link>
          ))}
          {hiddenKuCount > 0 ? (
            <button type="button" className="fx-more-toggle" onClick={() => setShowAllKus((v) => !v)}>
              {showAllKus ? "Show fewer" : `${hiddenKuCount} more verified units`}
            </button>
          ) : null}

          {gapActive && project.proposal ? (
            <div className="fx-gap-card">
              <strong>⚠ Missing node: {project.proposal.gapNode}</strong>
              <p>Blocks {project.proposal.blocks}. Resolve via the MCP proposal below or open Ontology.</p>
            </div>
          ) : null}

          {proposalState === "open" && project.proposal ? (
            <div className="fx-proposal">
              <div className="fx-proposal-top">
                <span className="fx-proposal-pill">MCP proposal</span>
                <span className="fx-proposal-meta">
                  {project.proposal.source} {project.proposal.summary} · {project.proposal.age}
                </span>
              </div>
              <p className="fx-proposal-rule">{project.proposal.rule}</p>
              <div className="fx-proposal-actions">
                <button type="button" className="fx-btn fx-btn-dark" onClick={acceptProposal}>
                  Accept
                </button>
                <button type="button" className="fx-btn" onClick={dismissProposal}>
                  Dismiss
                </button>
                <Link href="/triage">View in Triage</Link>
              </div>
            </div>
          ) : null}

          {proposalState !== "open" && undo ? (
            <div className="fx-proposal">
              <p className="fx-proposal-rule">
                Proposal {proposalState === "accepted" ? "accepted" : "dismissed"} in-session.
              </p>
              <div className="fx-proposal-actions">
                <button type="button" className="fx-btn" onClick={undoProposalAction}>
                  Undo
                </button>
                <Link href="/triage">View in Triage</Link>
              </div>
            </div>
          ) : null}

          <h2 className="fx-rail-h" style={{ marginTop: 16 }}>
            MCP Activity
            <Link href="/change-log">Change log</Link>
          </h2>
          <ul className="fx-activity">
            {project.activity.map((item) => (
              <li key={item.id}>
                <span>• {item.text}</span>
                <time>{item.age}</time>
              </li>
            ))}
            {project.activity.length === 0 ? (
              <li>
                <span>• No recent MCP activity</span>
                <time>—</time>
              </li>
            ) : null}
          </ul>
        </aside>
      </div>
    </div>
  );
}
