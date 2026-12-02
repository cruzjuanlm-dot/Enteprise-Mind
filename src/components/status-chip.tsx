import { statusTone } from "@/lib/hearthline-fixtures";

export function StatusChip({ status }: { status: string }) {
  return (
    <span className="soon-chip" data-tone={statusTone(status)}>
      {status}
    </span>
  );
}
