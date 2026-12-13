import Link from "next/link";
import { notFound } from "next/navigation";
import { RichText } from "@/components/rich-text";
import { entityNames, listUnits, readUnit } from "@/lib/catalog";
import { TYPE_LABEL, type TypeCode } from "@/lib/frontmatter";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return listUnits().map((unit) => ({ id: unit.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const unit = listUnits().find((item) => item.id === id);
  return { title: unit ? `${unit.title} · Flux` : "Unit · Flux" };
}

export default async function UnitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entry = listUnits().find((item) => item.id === id);
  if (!entry) notFound();
  const unit = await readUnit(entry);
  const names = entityNames();
  return (
    <main className="grid gap-6">
      <article className="panel p-6">
        <p className="meta">
          <Link href="/catalog">Catalog</Link>
          {" · "}
          {TYPE_LABEL[unit.entry.type as TypeCode]}
          {" · "}
          <span className="status" data-tone={unit.entry.status === "accepted" ? "success" : undefined}>
            {unit.entry.status}
          </span>
          {" · "}
          <span className="status" data-tone="neutral">
            {unit.entry.scope}
            {unit.entry.domain ? ` · ${unit.entry.domain}` : ""}
          </span>
        </p>
        <h1>{unit.entry.title}</h1>
        <p className="mt-3 text-sm text-[var(--muted)]">
          {unit.entry.id} · Owner {names.get(unit.entry.owner) ?? unit.entry.owner}
        </p>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Project {names.get(unit.entry.project) ?? unit.entry.project} · Source {unit.entry.sourceId}
          {unit.entry.meeting ? ` · ${unit.entry.meeting}` : ""}
          {unit.entry.meetingDate ? ` · ${unit.entry.meetingDate}` : ""}
        </p>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Git history of <code>{unit.entry.path}</code> is the version log.
          {unit.entry.supersedes ? ` This unit supersedes ${unit.entry.supersedes}.` : ""}
        </p>
        <div className="mt-6">
          <RichText markdown={unit.body} />
        </div>
      </article>
      <section className="panel p-5">
        <h2 className="text-2xl">Systems touched</h2>
        <ul className="mt-3 grid gap-2 text-sm">
          {unit.entry.entities.map((entityId) => (
            <li key={entityId}>
              <Link href={`/entities#${entityId}`}>{names.get(entityId) ?? entityId}</Link>
              <span className="text-[var(--muted)]"> · {entityId}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
