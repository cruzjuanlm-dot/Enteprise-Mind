"use client";

import { useMemo, useState } from "react";
import { RecordDrawer } from "@/components/record-drawer";
import { StatusChip } from "@/components/status-chip";

export type RegistryRow = {
  id: string;
  name: string;
  type: string;
  typeLabel: string;
  summary: string;
  attributes: { label: string; value: string }[];
};

export function EntityRegistry({ rows }: { rows: RegistryRow[] }) {
  const [type, setType] = useState("All");
  const [selected, setSelected] = useState<string | null>(null);
  const types = [...new Set(rows.map((row) => row.typeLabel))].sort((left, right) => left.localeCompare(right));
  const visible = rows.filter((row) => type === "All" || row.typeLabel === type);
  const current = visible.find((row) => row.id === selected) ?? null;
  const close = useMemo(() => () => setSelected(null), []);

  return (
    <>
      <label className="field filter-field">
        <span className="label flat">Type</span>
        <select value={type} onChange={(event) => setType(event.target.value)}>
          <option value="All">All</option>
          {types.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Registry</h2>
            <p>
              {visible.length} {visible.length === 1 ? "row" : "rows"}. Git stays the authority for units. This grid is the entity register.
            </p>
          </div>
        </div>
        {visible.length === 0 ? (
          <div className="empty-state">
            <p>No entities of this type.</p>
          </div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Id</th>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Summary</th>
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
                    <td>{row.name}</td>
                    <td>{row.typeLabel}</td>
                    <td>{row.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {current ? (
        <RecordDrawer title={current.name} onClose={close}>
          <div className="cluster">
            <StatusChip status={current.typeLabel} />
          </div>
          <p className="follow">{current.summary}</p>
          <p className="meta mono">{current.id}</p>
          <dl className="fields">
            {current.attributes.map((attribute) => (
              <div key={attribute.label}>
                <dt>{attribute.label}</dt>
                <dd>{attribute.value}</dd>
              </div>
            ))}
          </dl>
        </RecordDrawer>
      ) : null}
    </>
  );
}
