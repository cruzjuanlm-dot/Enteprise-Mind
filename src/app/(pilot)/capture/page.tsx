import Link from "next/link";
import { cookies } from "next/headers";
import { ErrorState, PageHeader } from "@/components/v2";
import { canIngest } from "@/lib/authz";
import { deskSettings } from "@/lib/desk/settings";
import { llmEnabled } from "@/lib/llm";
import { loadSeedEntities } from "@/lib/ontology";
import { errorText } from "@/lib/present";
import { meetDeployAccess } from "@/lib/recall/deploy-meet";
import { CLIENT_WORKSPACES } from "@/lib/recall/google-meet";
import { getContext } from "@/lib/session";
import { shortSourceHash } from "@/lib/v2/evidence-quote";
import { changeRequestLabel, resolveWorkspaceMode, WORKSPACE_MODE_COOKIE } from "@/lib/v2/workspace-mode";
import { CaptureJobsPanel, kindFromSourceSystem, type LiveCaptureJob } from "./_components/capture-jobs-panel";
import { MeetingCapture } from "./_components/meeting-capture";
import { TranscriptCapture } from "./_components/transcript-capture";

export const dynamic = "force-dynamic";

export const metadata = { title: "Capture · Flux" };

export default async function CapturePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; job?: string; state?: string }>;
}) {
  const params = await searchParams;
  const jar = await cookies();
  const workspaceMode = resolveWorkspaceMode(jar.get(WORKSPACE_MODE_COOKIE)?.value);
  const crLabel = changeRequestLabel(workspaceMode);

  try {
    const { actor, repo, mode } = await getContext();
    const access = meetDeployAccess(actor);
    const settings = deskSettings();
    const seedProjects = loadSeedEntities()
      .filter((entity) => entity.type === "project")
      .map((entity) => ({ id: entity.id, name: entity.name }));
    const notice = errorText(params.error);
    const modelOn = llmEnabled();
    const allowed = actor ? actor.memberships.some((membership) => canIngest(actor, membership.tenantId)) : false;

    const [projects, departments] = actor && allowed ? await Promise.all([repo.listProjects(actor), repo.listDepartments(actor)]) : [[], []];

    let liveJobs: LiveCaptureJob[] = [];
    if (actor) {
      const jobs = await repo.listJobs(actor);
      liveJobs = await Promise.all(
        jobs.map(async (job) => {
          let hash = shortSourceHash(job.id);
          let kind = "Upload";
          let unitCount = 0;
          let projectName: string | null = null;
          if (job.transcriptId) {
            const transcript = await repo.getTranscript(job.transcriptId);
            if (transcript) {
              hash = shortSourceHash(transcript.contentHash);
              kind = kindFromSourceSystem(transcript.sourceSystem);
              const units = await repo.listUnitsForTranscript(job.transcriptId);
              unitCount = units.length;
              if (transcript.projectId) {
                const project = await repo.getProject(transcript.projectId);
                projectName = project?.name ?? null;
              }
            }
          }
          return { job, hash, kind, unitCount, projectName };
        }),
      );
    }

    return (
      <main>
        <PageHeader
          title="Capture"
          description="Bring in a meeting or a document. Flux extracts candidate units, checks them against the standard, and sends them to triage."
        />

        {notice ? (
          <p className="v2-notice" data-tone="danger" role="alert">
            {notice}
          </p>
        ) : null}

        <p className="v2-muted" style={{ marginBottom: 16 }}>
          {modelOn
            ? "The model is on. Qwedia mode calls Vercel AI Gateway when extraction runs."
            : "The model is off, so extraction uses the deterministic reader. Unstated fields stay unknown."}{" "}
          {mode === "memory" ? "This session stores records in the local demo process." : "Records are stored for this company."}
        </p>

        <div className="v2-capture-grid">
          <MeetingCapture
            access={access}
            recallConfigured={settings.recallConfigured}
            subscriptionActive={settings.subscriptionActive}
            projects={projects.length > 0 ? projects : seedProjects}
            workspaces={[...CLIENT_WORKSPACES]}
          />
          <TranscriptCapture
            signedIn={Boolean(actor)}
            allowed={allowed}
            projects={projects}
            departments={departments}
          />
        </div>

        <CaptureJobsPanel
          liveJobs={liveJobs}
          selectedId={params.job}
          workspaceMode={workspaceMode}
          crLabel={crLabel}
        />
      </main>
    );
  } catch {
    return (
      <main>
        <PageHeader title="Capture" description="Bring in a meeting or a document." />
        <ErrorState title="Capture could not load" retryHref="/capture">
          <p>
            Something went wrong loading capture. <Link href="/capture">Retry</Link> or open{" "}
            <Link href="/triage">Triage</Link>.
          </p>
        </ErrorState>
      </main>
    );
  }
}
