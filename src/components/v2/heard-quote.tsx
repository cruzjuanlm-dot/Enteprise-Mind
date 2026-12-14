import type { ReactNode } from "react";

/** 'Heard in' quote: 2 px left rule + 12 px meta line. */
export function HeardQuote({
  quote,
  meta,
  children,
  className = "",
}: {
  quote?: ReactNode;
  meta?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <figure className={`v2-heard ${className}`.trim()}>
      {quote ? <blockquote className="v2-heard-quote">{quote}</blockquote> : null}
      {children}
      {meta ? <figcaption className="v2-heard-meta">{meta}</figcaption> : null}
    </figure>
  );
}
