import { LabelChip, ListRow, StatusIcon, type PropertyGroup } from "@/components/v2";
import {
  domainAreaLabel,
  normalizeStatus,
  scopeLabel,
  typeCodeLabel,
  unitDisplayId,
  unitInitials,
  unitTaskFields,
  unitTypeEntity,
} from "@/lib/v2/context-units";
import { formatDueLong } from "@/lib/v2/select-work";
import type { UnitIndexEntry } from "@/lib/unit-index";

export type UnitPropertiesModel = {
  entry: UnitIndexEntry;
  status: string;
  ownerLabel: string;
  projectLabel: string;
  systems: string[];
  sourceLabel: string;
};

export function buildUnitPropertyGroups(model: UnitPropertiesModel): PropertyGroup[] {
  const { entry, status, ownerLabel, projectLabel, systems, sourceLabel } = model;
  const task = unitTaskFields(entry);
  const typeLabel = typeCodeLabel(entry.type);
  const entity = unitTypeEntity(entry.type);

  return [
    {
      id: "properties",
      label: "Properties",
      rows: [
        {
          label: "Status",
          value: (
            <span className="ku-prop-v">
              <StatusIcon status={status} />
              {status}
            </span>
          ),
        },
        {
          label: "Owner",
          value: (
            <span className="ku-prop-v">
              <span className="ku-av" aria-hidden="true">
                {unitInitials(ownerLabel)}
              </span>
              {ownerLabel}
            </span>
          ),
        },
        {
          label: "Type",
          value: <LabelChip entity={entity}>{typeLabel}</LabelChip>,
        },
        {
          label: "Area",
          value: domainAreaLabel(entry.domain),
        },
        {
          label: "Scope",
          value: scopeLabel(entry.scope),
        },
      ],
    },
    {
      id: "task-fields",
      label: "Task fields",
      rows: [
        {
          label: "Due",
          value: task.due ? (
            <span className="ku-prop-v">
              <CalendarIcon />
              {formatDueLong(task.due)}
            </span>
          ) : (
            <code>unknown</code>
          ),
        },
        {
          label: "Depends on",
          value: task.dependsOn ? (
            <span className="ku-prop-v">
              <StatusIcon status="Confirmed" />
              {task.dependsOn}
            </span>
          ) : (
            <code>unknown</code>
          ),
        },
        {
          label: "Approval",
          value: task.approval ? (
            <span className="ku-prop-v">
              <CrGlyph />
              {task.approval}
            </span>
          ) : (
            <code>unknown</code>
          ),
        },
      ],
    },
    {
      id: "context",
      label: "Context",
      rows: [
        {
          label: "Project",
          value: (
            <span className="ku-prop-v">
              <ProjectIcon />
              {projectLabel}
            </span>
          ),
        },
        {
          label: "Systems",
          value:
            systems.length === 0 ? (
              <code>unknown</code>
            ) : (
              <span className="ku-sys-row">
                {systems.map((systemId) => (
                  <LabelChip key={systemId}>{systemId.replace(/^system\./, "")}</LabelChip>
                ))}
              </span>
            ),
        },
        {
          label: "Source",
          value: (
            <span className="ku-prop-v">
              <SourceIcon />
              {sourceLabel}
            </span>
          ),
        },
      ],
    },
  ];
}

export function unitPropertyChips(model: UnitPropertiesModel) {
  const task = unitTaskFields(model.entry);
  return (
    <>
      <span className="work-chip">
        <StatusIcon status={model.status} />
        {model.status}
      </span>
      <span className="work-chip">
        <span className="ku-av" aria-hidden="true">
          {unitInitials(model.ownerLabel)}
        </span>
        {model.ownerLabel}
      </span>
      <span className="work-chip">{task.due ? formatDueLong(task.due) : "No due date"}</span>
    </>
  );
}

export function ConnectedUnitRow({
  unit,
  relation,
}: {
  unit: UnitIndexEntry;
  relation: string;
}) {
  return (
    <ListRow href={`/knowledge-units/${encodeURIComponent(unit.id)}`} className="ku-row">
      <StatusIcon status={normalizeStatus(unit.status)} />
      <span className="ku-id">{unitDisplayId(unit.id)}</span>
      <span className="ku-conn-title">{unit.title}</span>
      <span className="ku-conn-rel">{relation}</span>
    </ListRow>
  );
}

function CalendarIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2" y="3" width="12" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M2 6.5h12M5 1.5v3M11 1.5v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function ProjectIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="12" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M6 2v12M10 2v7" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function SourceIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 1.8h5l3 3v9.4H4z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M9 1.8v3h3" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

function CrGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ color: "var(--accent)" }}>
      <circle cx="4" cy="3.5" r="1.6" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="4" cy="12.5" r="1.6" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="12" cy="12.5" r="1.6" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M4 5.1v5.8M12 10.9V6.5a2 2 0 0 0-2-2H7.5M9 3l-1.5 1.5L9 6"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
