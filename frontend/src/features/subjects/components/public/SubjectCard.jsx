import { Link } from "react-router-dom";

const iconColorBySlug = {
  mathematics: "var(--gw-color-primary)",
  science: "var(--gw-color-accent-cyan)",
  physics: "var(--gw-color-accent-amber)",
  chemistry: "var(--gw-color-accent-cyan)",
  biology: "var(--gw-color-secondary)",
  english: "var(--gw-color-accent-pink)",
  "social-science": "var(--gw-color-accent-violet)",
  geography: "var(--gw-color-accent-cyan)",
  economics: "var(--gw-color-accent-violet)",
  "computer-science": "var(--gw-color-primary)",
  hindi: "var(--gw-color-accent-orange)",
};

const positionCard = (card, clientX, clientY, tilt = 24) => {
  const bounds = card.getBoundingClientRect();
  const x = clientX - bounds.left;
  const y = clientY - bounds.top;

  card.style.setProperty("--subject-rotate-x", `${(0.5 - y / bounds.height) * tilt}deg`);
  card.style.setProperty("--subject-rotate-y", `${(x / bounds.width - 0.5) * tilt}deg`);
  card.style.setProperty("--subject-glare-x", `${x}px`);
  card.style.setProperty("--subject-glare-y", `${y}px`);
};

const resetCardPosition = (card) => {
  card.style.removeProperty("--subject-rotate-x");
  card.style.removeProperty("--subject-rotate-y");
  card.classList.remove("is-touching");
};

export default function SubjectCard({ subject }) {
  const handlePointerMove = (event) => {
    if (event.pointerType && event.pointerType !== "mouse") return;

    positionCard(event.currentTarget, event.clientX, event.clientY);
  };

  const handlePointerDown = (event) => {
    if (event.pointerType === "mouse") return;
    const card = event.currentTarget;
    card.classList.add("is-touching");
    positionCard(card, event.clientX, event.clientY, 14);
  };

  return (
    <div className="gw-subject-perspective">
      <article
        className="gw-subject-card group"
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={(event) => resetCardPosition(event.currentTarget)}
        onPointerCancel={(event) => resetCardPosition(event.currentTarget)}
        onPointerLeave={(event) => resetCardPosition(event.currentTarget)}
      >
        <div className="gw-subject-glare" aria-hidden="true" />

        <div className="gw-subject-card-content">
          <span
            className="gw-subject-icon"
            style={{ "--subject-icon-color": iconColorBySlug[subject.slug] || "var(--gw-color-primary)" }}
            aria-hidden="true"
          >
            {subject.icon || "✦"}
          </span>

          <h2 className="mt-6 text-lg font-bold text-brand-primary sm:text-xl">{subject.name}</h2>
          <p className="mt-3 line-clamp-3 flex-1 text-sm leading-6 text-brand-muted">
            {subject.description || `Build stronger ${subject.name} concepts with focused, personalised guidance.`}
          </p>

          <Link
            to={`/subjects/${encodeURIComponent(subject.slug)}`}
            className="gw-subject-link"
            aria-label={`Find ${subject.name} support`}
          >
            Find subject support
            <svg className="gw-subject-arrow h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0-7 7m7-7H3" />
            </svg>
          </Link>
        </div>
      </article>
    </div>
  );
}
