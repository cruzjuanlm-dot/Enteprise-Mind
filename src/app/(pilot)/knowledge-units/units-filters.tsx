"use client";

import { Suspense } from "react";
import { DOMAINS, UNIT_STATUSES } from "@/lib/frontmatter";
import {
  UNIT_FILTER_TYPES,
  type UnitListFilters,
} from "@/lib/v2/context-units";
import { FilterSelect } from "../projects/filter-select";

function FilterIcon() {
  return (
    <svg className="v2-ic" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M2 4h12M4.5 8h7M7 12h2" strokeLinecap="round" />
    </svg>
  );
}

function DisplayIcon() {
  return (
    <svg className="v2-ic" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.5M2.5 8h.5M2.5 12h.5" strokeLinecap="round" />
    </svg>
  );
}

export function UnitsFilters({
  filters,
  projects,
}: {
  filters: UnitListFilters;
  projects: { value: string; label: string }[];
}) {
  return (
    <Suspense fallback={<span className="v2-filter">Filter</span>}>
      <span className="ku-filter-wrap" title="Filter">
        <FilterIcon />
        <FilterSelect
          label="Type"
          name="type"
          value={filters.type ?? "Any"}
          options={[
            { value: "Any", label: "Any" },
            ...UNIT_FILTER_TYPES.map((type) => ({ value: type, label: type })),
          ]}
        />
        <FilterSelect
          label="Status"
          name="status"
          value={filters.status ?? "Any"}
          options={[
            { value: "Any", label: "Any" },
            ...UNIT_STATUSES.map((status) => ({ value: status, label: status })),
          ]}
        />
        <FilterSelect
          label="Domain"
          name="domain"
          value={filters.domain ?? "Any"}
          options={[
            { value: "Any", label: "Any" },
            ...DOMAINS.map((domain) => ({ value: domain, label: domain })),
          ]}
        />
        {projects.length > 0 ? (
          <FilterSelect
            label="Project"
            name="project"
            value={filters.project ?? "Any"}
            options={[
              { value: "Any", label: "Any" },
              ...projects.map((project) => ({ value: project.value, label: project.label })),
            ]}
          />
        ) : null}
      </span>
      <span className="ku-filter-wrap" title="Display">
        <DisplayIcon />
        <span className="v2-filter" aria-label="Display">
          <span className="k">Display</span>
          <span>Status</span>
        </span>
      </span>
    </Suspense>
  );
}
