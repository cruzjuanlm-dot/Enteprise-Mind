"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isNavActive, V2_BOTTOM_BAR } from "@/lib/v2/nav";
import { navIconFor } from "./icons";

export function BottomBar({ className = "" }: { className?: string }) {
  const pathname = usePathname();

  return (
    <nav className={`v2-bottom-bar ${className}`.trim()} aria-label="Phone">
      {V2_BOTTOM_BAR.map((item) => {
        const Icon = navIconFor(item.href);
        const active = isNavActive(pathname, item.href);
        return (
          <Link key={item.href} href={item.href} className={active ? "on" : undefined} aria-current={active ? "page" : undefined}>
            <Icon />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
