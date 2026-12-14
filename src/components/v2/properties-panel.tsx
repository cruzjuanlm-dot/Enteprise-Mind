import type { ReactNode } from "react";

export type PropertyRow = {
  label: string;
  value: ReactNode;
};

export type PropertyGroup = {
  id: string;
  label: string;
  rows: PropertyRow[];
};

export function PropertiesPanel({
  groups,
  className = "",
  chips,
  onOpenAll,
}: {
  groups: PropertyGroup[];
  className?: string;
  /** Mobile summary chips shown under the title. */
  chips?: ReactNode;
  onOpenAll?: () => void;
}) {
  return (
    <>
      {chips || onOpenAll ? (
        <div className="v2-props-chips">
          {chips}
          {onOpenAll ? (
            <button type="button" className="v2-btn v2-props-all" onClick={onOpenAll}>
              All properties
            </button>
          ) : null}
        </div>
      ) : null}
      <aside className={`v2-props ${className}`.trim()}>
        {groups.map((group) => (
          <div key={group.id}>
            <div className="v2-props-group">{group.label}</div>
            {group.rows.map((row) => (
              <div className="v2-props-row" key={`${group.id}-${row.label}`}>
                <div className="v2-props-k">{row.label}</div>
                <div className="v2-props-v">{row.value}</div>
              </div>
            ))}
          </div>
        ))}
      </aside>
    </>
  );
}
