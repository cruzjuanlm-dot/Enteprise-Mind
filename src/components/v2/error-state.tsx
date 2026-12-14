import type { ReactNode } from "react";
import { Button } from "./button";

export function ErrorState({
  title = "Something went wrong",
  children,
  retryHref,
}: {
  title?: string;
  children?: ReactNode;
  retryHref?: string;
}) {
  return (
    <div className="v2-error" role="alert">
      <div>
        <h2>{title}</h2>
        {children ? <div className="v2-error-body">{children}</div> : null}
        {retryHref ? (
          <div className="v2-empty-action">
            <Button href={retryHref} variant="secondary">
              Try again
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
