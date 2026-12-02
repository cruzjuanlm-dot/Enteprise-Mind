import Link from "next/link";

export function ProgramCard({
  title,
  summary,
  duration,
  tier,
  outcome,
  href,
  action,
}: {
  title: string;
  summary: string;
  duration: string;
  tier: string;
  outcome: string;
  href: string;
  action: string;
}) {
  return (
    <article className="program-card">
      <h2>{title}</h2>
      <p>{summary}</p>
      <dl>
        <div>
          <dt>Duration</dt>
          <dd>{duration}</dd>
        </div>
        <div>
          <dt>Tier</dt>
          <dd>{tier}</dd>
        </div>
        <div>
          <dt>Outcome</dt>
          <dd>{outcome}</dd>
        </div>
      </dl>
      <p className="fee">Fees to be announced.</p>
      <Link className="button" href={href}>
        {action}
      </Link>
    </article>
  );
}
