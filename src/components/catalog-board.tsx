"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { RecordDrawer } from "@/components/record-drawer";
import { StatusChip } from "@/components/status-chip";

export type CatalogRow = {
  id: string;
  title: string;
  type: string;
  status: string;
  project: string;
  owner: string;
  path: string;
  source: string;
  statement: string;
  sample: boolean;
  href: string | null;
};

const ALL = "All";

export function CatalogBoard({ rows }: { rows: CatalogRow[] }) {
  const [project, setProject] = useState(ALL);
  const [type, setType] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [selected, setSelected] = useState<string | null>(null);

  const projects = unique(rows.map((row) => row.project));
  const types = unique(rows.map((row) => row.type));
  const statuses = unique(rows.map((row) => row.status));
  const visible = rows.filter(
    (row) =>
      (project === ALL || row.project === project) &&
      (type === ALL || row.type === type) &&
      (status === ALL || row.status === status),
  );
  const current = visible.find((row) => row.id === selected) ?? null;
  const close = useMemo(() => () => setSelected(null), []);

  return (
    <>
      <div className="filters" aria-label="Catalog filters">
        <Filter label="Project" value={project} options={projects} onChange={setProject} />
        <Filter label="Type" value={type} options={types} onChange={setType} />
        <Filter label="Status" value={status} options={statuses} onChange={setStatus} />
      </div>
      <section className="panel" aria-labelledby="catalog-grid-heading">
        <div className="panel-heading">
          <div>
            <h2 id="catalog-grid-heading">Knowledge units</h2>
            <p>
              {visible.length} {visible.length === 1 ? "row" : "rows"}. Sample rows are the Hearthline capture set and are not governed files.
            </p>
          </div>
        </div>
        {visible.length === 0 ? (
          <div className="empty-state">
            <p>No units match these filters.</p>
            <p>Clear a filter to see the governed Kilnwatch files and the Hearthline sample.</p>
          </div>
        ) : (
          <div className="table-scroll grid-wide">
            <table>
              <thead>
                <tr>
                  <th>Id</th>
                  <th>Title</th>
                  <th>Project</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Owner</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <button className="table-action mono" type="button" onClick={() => setSelected(row.id)}>
                        {row.id}
                      </button>
                    </td>
                    <td>{row.title}</td>
                    <td>{row.project}</td>
                    <td className="mono">{row.type}</td>
                    <td>
                      <StatusChip status={row.status} />
                      {row.sample ? <StatusChip status="Sample" /> : null}
                    </td>
                    <td>{row.owner}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {current ? (
        <RecordDrawer title={current.title} onClose={close}>
          <div className="cluster">
            <StatusChip status={current.status} />
            {current.sample ? <StatusChip status="Sample" /> : <StatusChip status="Git" />}
            <span className="meta mono">{current.type}</span>
          </div>
          <p className="follow">{current.statement}</p>
          <dl className="fields">
            <div>
              <dt>Id</dt>
              <dd className="mono">{current.id}</dd>
            </div>
            <div>
              <dt>Project</dt>
              <dd>{current.project}</dd>
            </div>
            <div>
              <dt>Owner</dt>
              <dd>{current.owner}</dd>
            </div>
            <div>
              <dt>Source</dt>
              <dd className="mono">{current.source}</dd>
            </div>
            <div>
              <dt>Path</dt>
              <dd className="mono">{current.path}</dd>
            </div>
          </dl>
          {current.href ? (
            <p className="follow">
              <Link href={current.href}>Open the governed file</Link>
            </p>
          ) : (
            <p className="note" data-tone="warning">
              Sample fixture. It is not stored as a governed unit.
            </p>
          )}
        </RecordDrawer>
      ) : null}
    </>
  );
}

function Filter({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="field filter-field">
      <span className="label flat">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value={ALL}>{ALL}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function unique(values: string[]): string[] {
  return [...new Set(values)].sort((left, right) => left.localeCompare(right));
}
