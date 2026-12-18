import { notFound } from "next/navigation";
import { findFluxProject } from "@/lib/v2/projects-flux";
import "../projects-flux.css";
import { ProjectDetailWorkspace } from "../project-detail-workspace";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = findFluxProject(decodeURIComponent(id));
  return { title: project ? `${project.name} · Flux` : "Project · Flux" };
}

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = findFluxProject(decodeURIComponent(id));
  if (!project) notFound();

  return (
    <main>
      <ProjectDetailWorkspace project={project} />
    </main>
  );
}
