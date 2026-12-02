"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function LayoutMode() {
  const pathname = usePathname();
  useEffect(() => {
    const layout = pathname.startsWith("/standard")
      ? "reading"
      : pathname.startsWith("/verify")
        ? "operate"
        : "marketing";
    document.body.dataset.layout = layout;
  }, [pathname]);
  return null;
}
