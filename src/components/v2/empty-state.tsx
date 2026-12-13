import type { ReactNode } from "react";

export function EmptyState({
  title = "Nothing here yet",
  children,
  action,
}: {
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="v2-empty">
      <h2>{title}</h2>
      {children ? <div className="v2-empty-body">{children}</div> : null}
      {action ? <div className="v2-empty-action">{action}</div> : null}
    </div>
  );
}
