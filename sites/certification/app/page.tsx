import type { Metadata } from "next";
import Link from "next/link";
import { ValueCycleFigure } from "@/components/value-cycle-figure";

export const metadata: Metadata = {
  title: { absolute: "Value Cycle Framework Certification" },
};

const figureLabel =
  "Value cycle. The ring runs from Outside knowledge, through a gap marked Big Pause, to Organized, Value session, and Actionable value. Velocity, in the center, is average days per cycle. Enterprise debt crosses the ring.";

export default function HomePage() {
  return (
    <>
      <header className="hero">
        <h1>Records a team can act on.</h1>
        <p>Flux is an open standard for turning outside knowledge into those records.</p>
        <div className="hero-actions">
          <Link className="button" href="/standard">
            Read the standard
          </Link>
          <Link className="button secondary" href="/verify">
            Verify a credential
          </Link>
        </div>
      </header>
      <section className="stack-tight" aria-labelledby="cycle-title">
        <h2 id="cycle-title">The value cycle</h2>
        <ValueCycleFigure active={null} label={figureLabel} />
        <Link className="text-target" href="/value-cycle">
          Explain each part
        </Link>
      </section>
      <p className="quiet-links">
        <Link href="/courses">Browse courses</Link>
        <Link href="/certification">Certification</Link>
        <Link href="/implement">Implement</Link>
      </p>
    </>
  );
}
