import { Link } from "react-router-dom";

const NotFound = () => (
  <main className="grid min-h-[65vh] place-items-center bg-slate-50 px-5 py-16">
    <section className="max-w-xl text-center">
      <p className="text-sm font-bold uppercase tracking-[.2em] text-violet-600">404 · Page not found</p>
      <h1 className="mt-4 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">This page does not exist.</h1>
      <p className="mt-4 text-sm leading-7 text-slate-600">The address may be incorrect or the page may have moved.</p>
      <Link to="/" className="mt-7 inline-flex rounded-full bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-700">
        Return home
      </Link>
    </section>
  </main>
);

export default NotFound;
