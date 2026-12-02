import type { StationId } from "@/lib/cycle";

const stations: { id: StationId; name: string }[] = [
  { id: "outside", name: "Outside knowledge" },
  { id: "pause", name: "Big Pause" },
  { id: "organized", name: "Organized" },
  { id: "session", name: "Value session" },
  { id: "value", name: "Actionable value" },
];

const DEFAULT_CAPTION =
  "Value cycle. The ring runs from Outside knowledge, through a gap marked Big Pause, to Organized, Value session, and Actionable value. Velocity, in the center, is average days per cycle. Enterprise debt crosses the ring.";

export function ValueCycleFigure({
  active = null,
  label = DEFAULT_CAPTION,
}: {
  active?: StationId | null;
  label?: string;
}) {
  return (
    <figure className="cycle-figure">
      <div className="cycle-board" data-active={active ?? ""}>
        <div className="cycle-ring" aria-hidden="true">
          <svg viewBox="0 0 200 200">
            <circle cx="100" cy="100" r="62" fill="none" stroke="#c45c26" strokeWidth="3" strokeDasharray="330 60" strokeDashoffset="40" />
            <line x1="78" y1="118" x2="122" y2="118" stroke="#8a5a12" strokeWidth={active === "debt" ? "3" : "1.5"} />
            {stations.map((station, index) => {
              const angle = (-90 + index * 72) * (Math.PI / 180);
              const x = 100 + Math.cos(angle) * 62;
              const y = 100 + Math.sin(angle) * 62;
              const on = active === station.id;
              return <circle key={station.id} cx={x} cy={y} r={on ? 7 : 5} fill={on ? "#c45c26" : "#ffffff"} stroke="#c45c26" strokeWidth="2" />;
            })}
          </svg>
          <p className={active === "velocity" ? "cycle-hub is-active" : "cycle-hub"}>
            <span>Velocity</span>
            <small>average days per cycle</small>
          </p>
        </div>
        {stations.map((station) => (
          <p key={station.id} className="cycle-station" data-id={station.id}>
            {station.name}
          </p>
        ))}
        <p className={active === "debt" ? "cycle-debt is-active" : "cycle-debt"}>Enterprise debt</p>
      </div>
      <figcaption className="sr-only">{label}</figcaption>
    </figure>
  );
}
