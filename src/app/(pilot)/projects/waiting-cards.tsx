import Link from "next/link";
import type { WorkWaitingCard } from "@/lib/v2/work-page-fixtures";

function ReviewIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="4" cy="3.5" r="1.6" />
      <circle cx="4" cy="12.5" r="1.6" />
      <circle cx="12" cy="12.5" r="1.6" />
      <path d="M4 5.1v5.8M12 10.9V6.5a2 2 0 0 0-2-2H7.5M9 3l-1.5 1.5L9 6" />
    </svg>
  );
}

function QuestionIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 3h11v8H8l-3 2.5V11H2.5z" />
    </svg>
  );
}

export function WaitingCards({ cards }: { cards: WorkWaitingCard[] }) {
  if (cards.length === 0) return null;

  return (
    <section className="work-waiting" data-testid="waiting-cards" aria-label="Waiting on you">
      <div className="work-waiting-h">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 11V7a4 4 0 0 1 8 0v4l1 1.5H3z" />
          <path d="M6.5 14h3" />
        </svg>
        <span>Waiting on you</span>
        <span className="v2-muted">{cards.length}</span>
      </div>
      <div className="work-waiting-row">
        {cards.map((card) => (
          <Link key={card.id} href={card.href} className="work-waiting-card">
            <span className="work-waiting-ic" data-kind={card.kind}>
              {card.kind === "question" ? <QuestionIcon /> : <ReviewIcon />}
            </span>
            <span className="work-waiting-body">
              <span className="work-waiting-title">{card.title}</span>
              <span className="work-waiting-sub">{card.subtitle}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
