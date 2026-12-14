import type { ReactNode } from "react";

export function EmptyState({
  title = "Nothing here yet",
  children,
  action,
  icon,
}: {
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="v2-empty">
      {icon ? <div className="v2-empty-icon">{icon}</div> : null}
      <h2>{title}</h2>
      {children ? <div className="v2-empty-body">{children}</div> : null}
      {action ? <div className="v2-empty-action">{action}</div> : null}
    </div>
  );
}
