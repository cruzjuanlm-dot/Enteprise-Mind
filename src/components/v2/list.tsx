import type { HTMLAttributes, ReactNode } from "react";

export function List({
  children,
  className = "",
  ...rest
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div className={`v2-list ${className}`.trim()} role="list" {...rest}>
      {children}
    </div>
  );
}

export function ListColumns({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`v2-list-colh ${className}`.trim()}>{children}</div>;
}

export function ListGroup({
  title,
  count,
  children,
  className = "",
}: {
  title: ReactNode;
  count?: number;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <div className="v2-list-group-h">
        <span>{title}</span>
        {count != null ? <span className="v2-muted">{count}</span> : null}
      </div>
      {children}
    </section>
  );
}

type RowProps = HTMLAttributes<HTMLElement> & {
  children: ReactNode;
  selected?: boolean;
  href?: string;
  as?: "div" | "button" | "a";
};

export function ListRow({
  children,
  selected = false,
  className = "",
  href,
  as,
  ...rest
}: RowProps) {
  const classes = `v2-list-row${selected ? " is-selected" : ""} ${className}`.trim();
  if (href || as === "a") {
    return (
      <a href={href} className={classes} role="listitem" {...(rest as HTMLAttributes<HTMLAnchorElement>)}>
        {children}
      </a>
    );
  }
  if (as === "button") {
    return (
      <button type="button" className={classes} role="listitem" {...(rest as HTMLAttributes<HTMLButtonElement>)}>
        {children}
      </button>
    );
  }
  return (
    <div className={classes} role="listitem" {...rest}>
      {children}
    </div>
  );
}
