import type { CSSProperties, ReactNode } from "react";

export function Card({
  children,
  className = "",
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <section className={`v2-card ${className}`.trim()} style={style}>
      {children}
    </section>
  );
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

export function CardBody({
  children,
  className = "",
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={`v2-card-b ${className}`.trim()} style={style}>
      {children}
    </div>
  );
}
