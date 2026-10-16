import SubjectCard from "../../features/subjects/components/public/SubjectCard.jsx";
import { useSubjects } from "../../features/subjects/hooks/useSubjects.js";

export default function Subjects() {
  const { subjects, loading, error } = useSubjects();

  return (
    <main className="gw-subjects-page">
      <section className="gw-section gw-wrap">
        <header className="max-w-4xl">
          <p className="text-[11px] font-bold uppercase tracking-[.18em] text-brand-pink">Subject support</p>
          <h1 className="mt-3 text-3xl font-extrabold leading-[1.12] tracking-[-.045em] text-brand-primary sm:text-4xl md:text-5xl">
            Personalised support for every subject.
          </h1>
          <p className="mt-5 text-base leading-7 text-brand-muted sm:text-lg sm:leading-8">
            Explore our subjects and find the right support for your child. Share your class, learning goals and preferred schedule, and our team will help you find a suitable tutor.
          </p>
        </header>

        {loading ? (
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4" aria-label="Loading subjects">
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="h-64 animate-pulse rounded-2xl border border-brand-muted/20 bg-brand-surface p-6">
                <div className="h-12 w-12 rounded-lg bg-brand-primary/10" />
                <div className="mt-6 h-5 w-2/3 rounded bg-brand-muted/15" />
                <div className="mt-4 h-3 w-full rounded bg-brand-muted/15" />
                <div className="mt-2 h-3 w-4/5 rounded bg-brand-muted/15" />
              </div>
            ))}
          </div>
        ) : error ? (
          <p role="alert" className="mt-12 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        ) : subjects.length ? (
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {subjects.map((subject) => <SubjectCard key={subject._id} subject={subject} />)}
          </div>
        ) : (
          <p className="mt-12 rounded-xl bg-brand-amber/15 px-4 py-3 text-sm text-brand-text">No subjects are currently available.</p>
        )}
      </section>
    </main>
  );
}
