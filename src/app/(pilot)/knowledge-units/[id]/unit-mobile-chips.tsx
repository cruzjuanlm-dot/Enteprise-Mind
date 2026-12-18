"use client";

import { useState, type ReactNode } from "react";
import { BottomSheet, BottomSheetRow, type PropertyGroup } from "@/components/v2";

/** Phone: chips under the title + Properties sheet (v4-m-03 / v4-m-04). */
export function UnitMobileChips({
  chips,
  groups,
}: {
  chips: ReactNode;
  groups: PropertyGroup[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="v2-props-chips ku-inline-chips">
        {chips}
        <button type="button" className="v2-btn v2-props-all" onClick={() => setOpen(true)}>
          All properties
        </button>
      </div>
      <BottomSheet open={open} title="Properties" onClose={() => setOpen(false)}>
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
  );
}
