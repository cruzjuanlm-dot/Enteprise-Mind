import type { ReactNode, TableHTMLAttributes } from "react";

export function Table({
  children,
  className = "",
  ...rest
}: TableHTMLAttributes<HTMLTableElement> & { children: ReactNode }) {
  return (
    <div className="v2-table-scroll">
      <table className={`v2-table ${className}`.trim()} {...rest}>
        {children}
      </table>
    </div>
  );
}

export function TableHead({ children }: { children: ReactNode }) {
  return <thead>{children}</thead>;
}

export function TableBody({ children }: { children: ReactNode }) {
  return <tbody>{children}</tbody>;
}

export function TableRow({
  children,
  selected = false,
}: {
  children: ReactNode;
  selected?: boolean;
}) {
  return <tr className={selected ? "sel" : undefined}>{children}</tr>;
}
