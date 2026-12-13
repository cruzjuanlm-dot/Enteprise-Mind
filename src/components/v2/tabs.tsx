import Link from "next/link";
import type { ReactNode } from "react";

export type TabItem = {
  id: string;
  label: string;
  href?: string;
  count?: number;
  active?: boolean;
};

export function Tabs({
  items,
  className = "",
}: {
  items: TabItem[];
  className?: string;
}) {
  return (
    <div className={`v2-tabs ${className}`.trim()} role="tablist">
      {items.map((item) => {
        const classNameInner = item.active ? "on" : undefined;
        const body = (
          <>
            {item.label}
            {item.count != null ? <span className="v2-tabs-n">{item.count}</span> : null}
          </>
        );
        if (item.href) {
          return (
            <Link key={item.id} href={item.href} className={classNameInner} role="tab" aria-selected={item.active}>
              {body}
            </Link>
          );
        }
        return (
          <span key={item.id} className={classNameInner} role="tab" aria-selected={item.active}>
            {body}
          </span>
        );
      })}
    </div>
  );
}

export function TabsPanel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={className}>{children}</div>;
}
