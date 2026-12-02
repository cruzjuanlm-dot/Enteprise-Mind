import { MeetingDesk, type MeetingGridRow } from "@/components/meeting-desk";
import { DEMO_MEETING, loadMeetingBoard, MEETING_STEPS } from "@/lib/desk/meetings";
import { deskSnapshot } from "@/lib/desk/store";
import { captureQueue, SAMPLE_MEETINGS } from "@/lib/hearthline-fixtures";

export const dynamic = "force-dynamic";

export default async function MeetingsPage() {
  const board = await loadMeetingBoard();
  const step = Math.min(deskSnapshot().meetingStep, MEETING_STEPS.length - 1);
  const current = MEETING_STEPS[step] ?? MEETING_STEPS[0];
  const rows: MeetingGridRow[] = [
    ...board.meetings.map((meeting) => ({
      id: meeting.id,
      title: meeting.title,
      projectId: meeting.projectId,
      startsAt: meeting.startsAt,
      kind: "workspace" as const,
      detail: meeting.id === DEMO_MEETING.id ? "Workspace meeting. Recall is mocked on this page and no request is sent." : "Workspace meeting.",
    })),
    ...SAMPLE_MEETINGS.map((meeting) => ({
      id: meeting.id,
      title: meeting.title,
      projectId: meeting.projectId,
      startsAt: meeting.startsAt,
      kind: "sample" as const,
      detail: `${meeting.department}. Sample source. The transcript file is not stored in this app.`,
    })),
  ];

  return (
    <main>
      <header className="page-heading">
        <div>
          <h2>Sources</h2>
          <p>
            Showing {board.source === "supabase" ? "Supabase" : "the fictional seed"}, plus the Hearthline sample meetings. Open a row for the extracted units.
          </p>
        </div>
      </header>
      {board.note ? <p className="notice">{board.note}</p> : null}
      <MeetingDesk rows={rows} queue={captureQueue()} />
      <section className="panel follow" aria-labelledby="mock-heading">
        <div className="panel-heading">
          <div>
            <h2 id="mock-heading">Mocked Recall · {DEMO_MEETING.title}</h2>
            <p>{current.label}. {current.detail}</p>
          </div>
          <form action="/api/desk/meeting" method="post">
            <button className="btn" type="submit">
              {step === MEETING_STEPS.length - 1 ? "Run the mock again" : "Advance the mock"}
            </button>
          </form>
        </div>
        <div className="panel-body">
          <dl className="fields">
            <div>
              <dt>When</dt>
              <dd className="mono">2026-11-20 15:00 UTC</dd>
            </div>
            <div>
              <dt>Bot</dt>
              <dd className="mono">{DEMO_MEETING.recallBotId}</dd>
            </div>
            <div>
              <dt>Speakers</dt>
              <dd>{DEMO_MEETING.speakers.join(", ")}</dd>
            </div>
            <div>
              <dt>Artifact</dt>
              <dd className="mono">
                {DEMO_MEETING.segmentCount} segments · {DEMO_MEETING.contentSha256.slice(0, 12)}
              </dd>
            </div>
          </dl>
        </div>
        <ol className="steps" aria-label="Recall lifecycle">
          {MEETING_STEPS.map((item, index) => (
            <li key={item.id} data-current={item.id === current.id ? "true" : undefined} data-done={index < step ? "true" : undefined}>
              <strong>{item.label}</strong>
              <p className="meta">{item.detail}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
