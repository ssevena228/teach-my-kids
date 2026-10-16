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

const descriptions = {
  mathematics: "Develop problem-solving skills and a clear understanding of mathematical concepts.",
  science: "Explore scientific concepts through clear explanations and everyday examples.",
  english: "Strengthen reading, writing and grammar for confident communication.",
  hindi: "Build fluency in reading and writing, with support in grammar and literature.",
  "social-science": "Understand history, geography and civics with structured, engaging lessons.",
  "environmental-studies-evs": "Discover the natural world and understand how people and the environment connect.",
  physics: "Understand core principles and apply them to numerical and practical problems.",
  chemistry: "Build a strong foundation in chemical concepts, reactions and problem-solving.",
  biology: "Explore living systems with clear explanations, diagrams and guided practice.",
  "computer-science": "Learn computing fundamentals and develop practical programming skills.",
  accountancy: "Understand accounting principles and practise preparing financial statements.",
  "business-studies": "Explore business concepts, management principles and real-world applications.",
  economics: "Understand economic ideas and develop skills in analysis and interpretation.",
  geography: "Explore places, environments and the connections between people and the planet.",
  history: "Understand key events and develop skills in historical analysis and interpretation.",
  "political-science": "Explore political ideas, institutions and the foundations of democracy.",
  sanskrit: "Build a foundation in Sanskrit grammar, vocabulary and text comprehension.",
  "jee-preparation": "Strengthen concepts in physics, chemistry and mathematics with focused exam practice.",
  "neet-preparation": "Build exam readiness in biology, chemistry and physics with structured practice.",
  "cuet-preparation": "Prepare for your chosen subjects with concept revision and exam-focused practice.",
};

export default function SubjectCard({ subject }) {
  const description = subject.description?.trim();
  const displayDescription = description && !description.startsWith("Build stronger ")
    ? description
    : descriptions[subject.slug] || "Build subject knowledge and confidence through personalised lessons and guided practice.";

  return (
    <div className="gw-subject-perspective">
      <article
        className="gw-subject-card group"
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

          <h2 className="gw-subject-title">{subject.name}</h2>
          <p className="gw-subject-description">
            {displayDescription}
          </p>

          <Link
            to={`/subjects/${encodeURIComponent(subject.slug)}`}
            className="gw-subject-link"
            aria-label={`Explore ${subject.name}`}
          >
            Explore subject
            <svg className="gw-subject-arrow h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0-7 7m7-7H3" />
            </svg>
          </Link>
        </div>
      </article>
    </div>
  );
}
