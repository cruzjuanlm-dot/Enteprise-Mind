import { Tabs } from "./tabs";

export function TriageTabs({
  active,
  candidateCount,
  reviewCount,
  resolvedCount,
}: {
  active: "candidates" | "reviews" | "resolved";
  candidateCount?: number;
  reviewCount?: number;
  resolvedCount?: number;
}) {
  return (
    <Tabs
      items={[
        {
          id: "candidates",
          label: "Candidates",
          href: "/triage",
          active: active === "candidates",
          count: candidateCount,
        },
        {
          id: "reviews",
          label: "Reviews",
          href: "/triage/reviews",
          active: active === "reviews",
          count: reviewCount,
        },
        {
          id: "resolved",
          label: "Resolved",
          href: "/triage?tab=resolved",
          active: active === "resolved",
          count: resolvedCount,
        },
      ]}
    />
  );
}
