import { notFound } from "next/navigation";
import { Button, PageHeader } from "@/components/v2";
import { findWorkTask } from "@/lib/v2/select-work";
import "../../work-pages.css";
import { TaskDetail } from "../task-detail";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const task = findWorkTask(decodeURIComponent(id));
  return { title: task ? `${task.title} · Flux` : "Task · Flux" };
}

export default async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const task = findWorkTask(decodeURIComponent(id));
  if (!task) notFound();

  return (
    <main>
      <PageHeader
        title={task.title}
        actions={
          <>
            <Button variant="primary">Mark done</Button>
            <Button variant="ghost" href="/tasks">
              Back to tasks
            </Button>
          </>
        }
      />
      <TaskDetail task={task} />
    </main>
  );
}
