import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={`v2-card ${className}`.trim()}>{children}</section>;
}

export function CardHeader({
  title,
  meta,
  children,
}: {
  title?: ReactNode;
  meta?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="v2-card-h">
      {title ? <h2>{title}</h2> : null}
      {children}
      {meta ? <span className="v2-muted">{meta}</span> : null}
    </div>
  );
}

export function CardBody({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`v2-card-b ${className}`.trim()}>{children}</div>;
}
