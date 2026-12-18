import { selectFluxProjects } from "@/lib/v2/projects-flux";
import "./projects-flux.css";
import { ProjectsWorkspace } from "./projects-workspace";

export const metadata = { title: "Projects · Flux" };
export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const projects = selectFluxProjects();
  return (
    <main>
      <ProjectsWorkspace projects={projects} />
    </main>
  );
}
