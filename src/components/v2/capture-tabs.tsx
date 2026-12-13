import { Tabs } from "./tabs";

export function CaptureTabs({ active }: { active: "meetings" | "compile" | "ingest" }) {
  return (
    <Tabs
      items={[
        { id: "meetings", label: "Meetings", href: "/capture", active: active === "meetings" },
        { id: "compile", label: "Compile", href: "/capture/compile", active: active === "compile" },
        { id: "ingest", label: "Ingest", href: "/capture/ingest", active: active === "ingest" },
      ]}
    />
  );
}
