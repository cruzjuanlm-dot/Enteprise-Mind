"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Fragment, type ReactNode } from "react";
import { crumbsForPath } from "@/lib/v2/nav";
import { IconChevron } from "./icons";
import { Tabs, type TabItem } from "./tabs";

export function PageHeader({
  title,
  description,
  actions,
  viewBar,
  tabs,
  showBreadcrumb = true,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Optional view-bar content (Filter / Display / custom controls). */
  viewBar?: ReactNode;
  /** Optional pill tabs rendered in the 44 px view bar. */
  tabs?: TabItem[];
  showBreadcrumb?: boolean;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams?.toString() ? `?${searchParams.toString()}` : "";
  const crumbs = crumbsForPath(pathname, search);

  return (
    <>
      <header className="v2-ph">
        <div className="v2-ph-main">
          {showBreadcrumb ? (
            <nav className="v2-crumbs" aria-label="Breadcrumb">
              {crumbs.map((crumb, index) => (
                <Fragment key={`${crumb.label}-${index}`}>
                  {index > 0 ? <IconChevron className="v2-ic v2-sep" style={{ width: 12, height: 12, transform: "rotate(-90deg)" }} /> : null}
                  {crumb.href && index < crumbs.length - 1 ? (
                    <Link href={crumb.href}>{crumb.label}</Link>
                  ) : (
                    <b>{index === crumbs.length - 1 ? title : crumb.label}</b>
                  )}
                </Fragment>
              ))}
            </nav>
          ) : (
            <h1>{title}</h1>
          )}
        </div>
        {actions ? <div className="v2-ph-actions">{actions}</div> : null}
      </header>
      {description ? <p className="v2-ph-summary">{description}</p> : null}
      {tabs || viewBar ? (
        <div className="v2-vb">
          {tabs ? <Tabs items={tabs} /> : null}
          {viewBar}
        </div>
      ) : null}
    </>
  );
}
