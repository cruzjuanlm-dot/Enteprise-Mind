import { notFound } from "next/navigation";
import { Button, PageHeader } from "@/components/v2";
import { findWorkProject } from "@/lib/v2/select-work";
import "../../work-pages.css";
import { ProjectsDetail } from "../projects-detail";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = findWorkProject(decodeURIComponent(id));
  return { title: project ? `${project.name} · Flux` : "Project · Flux" };
}

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = findWorkProject(decodeURIComponent(id));
  if (!project) notFound();

  return (
    <main>
      <PageHeader
        title={project.name}
        actions={
          <Button variant="ghost" href="/projects">
            Back to projects
          </Button>
        }
      />
      <ProjectsDetail project={project} />
    </main>
  );
}
