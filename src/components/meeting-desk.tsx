"use client";

import { useMemo, useState } from "react";
import { RecordDrawer } from "@/components/record-drawer";
import { StatusChip } from "@/components/status-chip";
import { itemsForMeeting, type SampleItem } from "@/lib/hearthline-fixtures";

export type MeetingGridRow = {
  id: string;
  title: string;
  projectId: string;
  startsAt: string | null;
  kind: "workspace" | "sample";
  detail: string;
};

export function MeetingDesk({
  rows,
  queue,
}: {
  rows: MeetingGridRow[];
  queue: SampleItem[];
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const current = rows.find((row) => row.id === selected) ?? null;
  const extracted = current ? itemsForMeeting(current.title) : [];
  const close = useMemo(() => () => setSelected(null), []);

  return (
    <div className="capture">
      <section className="panel" aria-labelledby="meetings-grid-heading">
        <div className="panel-heading">
          <div>
            <h2 id="meetings-grid-heading">Sources</h2>
            <p>Meetings that produced units. A row opens the extracted items. The transcript is not kept.</p>
          </div>
        </div>
        {rows.length === 0 ? (
          <div className="empty-state">
            <p>No meetings are on the board.</p>
            <p>The Hearthline sample appears here when the workspace list is empty.</p>
          </div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Meeting</th>
                  <th>Project</th>
                  <th>Date</th>
                  <th>Items</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const count = itemsForMeeting(row.title).length;
                  return (
                    <tr key={row.id}>
                      <td>
                        <button className="table-action" type="button" onClick={() => setSelected(row.id)}>
                          {row.title}
                        </button>
                      </td>
                      <td className="mono">{row.projectId}</td>
                      <td className="mono">{row.startsAt ? row.startsAt.slice(0, 10) : "—"}</td>
                      <td>{count > 0 ? count : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="panel" aria-labelledby="capture-queue-heading">
        <div className="panel-heading">
          <div>
            <h2 id="capture-queue-heading">Capture queue</h2>
            <p>Proposed and unresolved items from the Hearthline sample. They are not stored.</p>
          </div>
        </div>
        {queue.length === 0 ? (
          <div className="empty-state">
            <p>The capture queue is clear.</p>
          </div>
        ) : (
          <ul className="queue">
            {queue.map((item) => (
              <li key={item.id}>
                <div>
                  <span className="queue-title">{item.title}</span>
                  <span className="meta">
                    <span className="mono">{item.id}</span> · {item.project}
                  </span>
                </div>
                <div className="cluster">
                  <StatusChip status={item.status} />
                  <StatusChip status="Sample" />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      {current ? (
        <RecordDrawer title={current.title} onClose={close}>
          <p className="meta">{current.detail}</p>
          <dl className="fields">
            <div>
              <dt>Project</dt>
              <dd className="mono">{current.projectId}</dd>
            </div>
            <div>
              <dt>Date</dt>
              <dd className="mono">{current.startsAt ? current.startsAt.slice(0, 10) : "Unknown"}</dd>
            </div>
          </dl>
          {extracted.length === 0 ? (
            <div className="empty-state">
              <p>No extracted units are attached to this meeting in the sample.</p>
              <p>Workspace meetings keep a hash and a segment count. The words are discarded.</p>
            </div>
          ) : (
            <ul className="queue follow">
              {extracted.map((item) => (
                <li key={item.id}>
                  <div>
                    <span className="queue-title">{item.title}</span>
                    <span className="meta mono">{item.id}</span>
                  </div>
                  <StatusChip status={item.status} />
                  <p>{item.statement}</p>
                </li>
              ))}
            </ul>
          )}
        </RecordDrawer>
      ) : null}
    </div>
  );
}
