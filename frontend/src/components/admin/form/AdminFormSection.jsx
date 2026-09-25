export default function AdminFormSection({ title, subtitle, children }) {
  return <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
    <div className="mb-4">
      <h3 className="font-semibold text-slate-900">{title}</h3>
      {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      </div>{children}
      </section>;
}
