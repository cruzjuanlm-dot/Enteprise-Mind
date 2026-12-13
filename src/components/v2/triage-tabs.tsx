import { Tabs } from "./tabs";

export function TriageTabs({
  active,
  reviewCount,
}: {
  active: "conflicts" | "reviews";
  reviewCount?: number;
}) {
  return (
    <Tabs
      items={[
        { id: "conflicts", label: "Conflicts", href: "/triage", active: active === "conflicts" },
        {
          id: "reviews",
          label: "Reviews",
          href: "/triage/reviews",
          active: active === "reviews",
          count: reviewCount,
        },
      ]}
    />
  );
}
