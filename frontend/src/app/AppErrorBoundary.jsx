import { Component } from "react";
import { useSiteSettings } from "../features/site-settings/hooks/useSiteSettings.js";

const ErrorBrandName = () => {
  const { brandName } = useSiteSettings();
  return <>{brandName}</>;
};

class AppErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, details) {
    if (import.meta.env.DEV) console.error("Application render failed", error, details);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 px-5">
        <section className="max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-violet-600"><ErrorBrandName /></p>
          <h1 className="mt-3 text-2xl font-bold text-slate-950">Something went wrong</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">The page could not be displayed. Reload it to try again.</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-6 rounded-full bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700">
            Reload page
          </button>
        </section>
      </main>
    );
  }
}

export default AppErrorBoundary;
