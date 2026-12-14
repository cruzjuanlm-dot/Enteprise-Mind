"use client";

import { useState, type ReactNode } from "react";
import { BottomSheet, BottomSheetRow } from "./bottom-sheet";
import { PropertiesPanel, type PropertyGroup } from "./properties-panel";

export function DetailLayout({
  children,
  properties,
  propertyChips,
  className = "",
}: {
  children: ReactNode;
  properties?: PropertyGroup[];
  propertyChips?: ReactNode;
  className?: string;
}) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const groups = properties ?? [];

  return (
    <div className={`v2-detail ${className}`.trim()}>
      <div className="v2-detail-main">
        <div className="v2-detail-col">{children}</div>
      </div>
      {groups.length > 0 ? (
        <>
          <PropertiesPanel
            groups={groups}
            chips={propertyChips}
            onOpenAll={() => setSheetOpen(true)}
          />
          <BottomSheet open={sheetOpen} title="Properties" onClose={() => setSheetOpen(false)}>
            {groups.map((group) => (
              <div key={group.id}>
                <div className="v2-props-group" style={{ padding: "8px 16px 0" }}>
                  {group.label}
                </div>
                {group.rows.map((row) => (
                  <BottomSheetRow key={`${group.id}-${row.label}`} label={row.label}>
                    {row.value}
                  </BottomSheetRow>
                ))}
              </div>
            ))}
          </BottomSheet>
        </>
      ) : null}
    </div>
  );
}
