import { GoogleMeetDeploy } from "@/components/google-meet-deploy";
import { KnowledgeInstructions } from "@/components/knowledge-instructions";
import { MeetingDesk, type MeetingGridRow } from "@/components/meeting-desk";
import { CaptureTabs } from "@/components/v2/capture-tabs";
import { PageHeader } from "@/components/v2";
import { DEMO_MEETING, loadMeetingBoard, MEETING_STEPS } from "@/lib/desk/meetings";
import { deskSettings } from "@/lib/desk/settings";
import { deskSnapshot } from "@/lib/desk/store";
import { captureQueue, SAMPLE_MEETINGS } from "@/lib/hearthline-fixtures";
import { describeKnowledgeUnitInstructions } from "@/lib/knowledge/instructions";
import { loadSeedEntities } from "@/lib/ontology";
import { meetDeployAccess } from "@/lib/recall/deploy-meet";
import { CLIENT_WORKSPACES } from "@/lib/recall/google-meet";
import { getContext } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata = { title: "Capture · Flux" };

export default async function CapturePage() {
  const [{ actor }, board] = await Promise.all([getContext(), loadMeetingBoard()]);
  const access = meetDeployAccess(actor);
  const settings = deskSettings();
  const projects = loadSeedEntities()
    .filter((entity) => entity.type === "project")
    .map((entity) => ({ id: entity.id, name: entity.name }));
  const instructions = describeKnowledgeUnitInstructions();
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
      <PageHeader
        title="Capture"
        description={`Send Flux Bot into a Google Meet, then open a source for its units. Showing ${
          board.source === "supabase" ? "Supabase" : "the fictional seed"
        }, plus the Hearthline sample meetings. The transcript is not kept.`}
      />
      <CaptureTabs active="meetings" />
      {board.note ? <p className="notice">{board.note}</p> : null}
      <GoogleMeetDeploy
        access={access}
        recallConfigured={settings.recallConfigured}
        subscriptionActive={settings.subscriptionActive}
        projects={projects}
        workspaces={[...CLIENT_WORKSPACES]}
      />
      <KnowledgeInstructions
        access={access}
        source={instructions.source}
        instructions={instructions.instructions}
        appendixPending={instructions.appendixPending}
      />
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
