import Link from "next/link";
import type { ReactNode } from "react";
import { DOMAINS, UNIT_STATUSES } from "@/lib/frontmatter";
import {
  filterUnits,
  type UnitListFilters,
  UNIT_FILTER_TYPES,
  unitFilterHref,
} from "@/lib/v2/context-units";

export function UnitsFilters({
  filters,
  projects,
}: {
  filters: UnitListFilters;
  projects: { value: string; label: string }[];
}) {
  return (
    <div className="v2-filters" aria-label="Filter knowledge units">
      <span className="v2-filter-label">Type</span>
      <Chip href={unitFilterHref("/knowledge-units", filters, { type: null })} active={!filters.type}>
        All
      </Chip>
      {UNIT_FILTER_TYPES.map((type) => (
        <Chip
          key={type}
          href={unitFilterHref("/knowledge-units", filters, { type })}
          active={(filters.type ?? "").toUpperCase() === type}
        >
          {type}
        </Chip>
      ))}

      <span className="v2-filter-label">Status</span>
      <Chip href={unitFilterHref("/knowledge-units", filters, { status: null })} active={!filters.status}>
        All
      </Chip>
      {UNIT_STATUSES.map((status) => (
        <Chip
          key={status}
          href={unitFilterHref("/knowledge-units", filters, { status })}
          active={(filters.status ?? "").toLowerCase() === status.toLowerCase()}
        >
          {status}
        </Chip>
      ))}

      <span className="v2-filter-label">Domain</span>
      <Chip href={unitFilterHref("/knowledge-units", filters, { domain: null })} active={!filters.domain}>
        All
      </Chip>
      {DOMAINS.map((domain) => (
        <Chip
          key={domain}
          href={unitFilterHref("/knowledge-units", filters, { domain })}
          active={(filters.domain ?? "").toLowerCase() === domain}
        >
          {domain}
        </Chip>
      ))}

      {projects.length > 0 ? (
        <>
          <span className="v2-filter-label">Project</span>
          <Chip href={unitFilterHref("/knowledge-units", filters, { project: null })} active={!filters.project}>
            All
          </Chip>
          {projects.map((project) => (
            <Chip
              key={project.value}
              href={unitFilterHref("/knowledge-units", filters, { project: project.value })}
              active={(filters.project ?? "").toLowerCase() === project.value.toLowerCase()}
            >
              {project.label}
            </Chip>
          ))}
        </>
      ) : null}
    </div>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link href={href} className={`v2-filter-chip ${active ? "on" : ""}`} aria-current={active ? "page" : undefined}>
      {children}
    </Link>
  );
}

export { filterUnits };
