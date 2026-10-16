const FinancePerson = ({ name, code }) => <div className="min-w-36"><strong className="block text-slate-900">{name}</strong>{code && <span className="mt-1 block font-mono text-xs text-indigo-700">{code}</span>}</div>;

export default FinancePerson;
