export default function AdminFormField({ label, required, children, className = "" }) {
  return <label className={`block text-sm font-medium text-slate-700 ${className}`}>{label}{required && <span className="text-red-500"> *</span>}{children}</label>;
}
