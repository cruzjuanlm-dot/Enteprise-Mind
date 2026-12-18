import type { KeyboardEvent } from "react";
import type { RowStatusIcon } from "@/lib/v2/projects-flux";

/** Linear-inspired status glyphs for Projects tree / detail rows. */
export function FluxStatusIcon({
  status,
  className = "fx-status",
  interactive,
  onClick,
  title,
}: {
  status: RowStatusIcon;
  className?: string;
  interactive?: boolean;
  onClick?: () => void;
  title?: string;
}) {
  const label = title ?? status.replace("_", " ");
  const props = {
    className,
    viewBox: "0 0 14 14",
    "aria-label": label,
    role: interactive ? ("button" as const) : undefined,
    tabIndex: interactive ? 0 : undefined,
    onClick,
    onKeyDown: interactive
      ? (event: KeyboardEvent<SVGSVGElement>) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onClick?.();
          }
        }
      : undefined,
  };

  if (status === "done") {
    return (
      <svg {...props}>
        <circle cx="7" cy="7" r="6" fill="#5E6AD2" />
        <path
          d="M4.3 7.2l1.8 1.8 3.6-3.8"
          stroke="#fff"
          strokeWidth="1.5"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (status === "delivering") {
    return (
      <svg {...props}>
        <circle cx="7" cy="7" r="5.5" fill="none" stroke="#D97706" strokeWidth="1.5" />
        <path d="M7 3.5a3.5 3.5 0 0 1 0 7z" fill="#D97706" />
      </svg>
    );
  }

  if (status === "at_risk") {
    return (
      <svg {...props}>
        <path d="M7 1.8 12.6 12H1.4L7 1.8Z" fill="none" stroke="#D97706" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M7 5.2v3.2M7 10.2h.01" stroke="#D97706" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (status === "planned") {
    return (
      <svg {...props}>
        <circle
          cx="7"
          cy="7"
          r="5.5"
          fill="none"
          stroke="#9CA3AF"
          strokeWidth="1.5"
          strokeDasharray="2.2 2"
        />
      </svg>
    );
  }

  return (
    <svg {...props}>
      <circle cx="7" cy="7" r="5.5" fill="none" stroke="#9CA3AF" strokeWidth="1.5" />
    </svg>
  );
}
