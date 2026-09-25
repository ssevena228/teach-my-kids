const StepIllustration = ({ step }) => {
  const shared = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" };
  if (step === 0) return <svg viewBox="0 0 140 100" className="h-full w-full" aria-hidden="true">
    <rect x="24" y="15" width="82" height="67" rx="5" fill="#fff" stroke="#64748b" strokeWidth="2" />
    <path d="M29 15h72a5 5 0 0 1 5 5v8H24v-8a5 5 0 0 1 5-5Z" fill="#5b4fe9" />
    <circle cx="31" cy="21.5" r="1.5" fill="#ffbb58" /><circle cx="37" cy="21.5" r="1.5" fill="#ff8c69" />
    <g fill="#f8fafc" stroke="#94a3b8"><rect x="32" y="34" width="66" height="9" rx="2" /><rect x="32" y="48" width="66" height="9" rx="2" /><rect x="32" y="62" width="33" height="9" rx="2" /></g>
    <path d="M72 62h26v12H72z" fill="#6958e8" /><path d="m98 70 14 5-6 3-3 7Z" fill="#39a0a8" stroke="#334155" strokeWidth="1.5" />
    <path d="m35 77 3 3 6-7" {...shared} stroke="#6d5ce8" />
  </svg>;
  if (step === 1) return <svg viewBox="0 0 140 100" className="h-full w-full" aria-hidden="true">
    <rect x="70" y="17" width="55" height="43" rx="4" fill="#fff" stroke="#64748b" strokeWidth="2" /><path d="M77 50V38l9-7 9 5 10-11 12 7v18Z" fill="#ddd8ff" /><path d="m77 42 9-8 9 4 10-11 12 6" {...shared} stroke="#6958e8" />
    <rect x="15" y="38" width="32" height="26" rx="3" fill="#fff" stroke="#94a3b8" /><path d="M21 57V46h20v11" fill="#d9d5ff" /><path d="M31 46v11M21 52h20" stroke="#6958e8" />
    <circle cx="61" cy="40" r="12" fill="#f0a47d" /><path d="M50 39c0-12 6-17 13-17 9 0 14 7 11 18l-5-7c-5 3-11 3-16 1Z" fill="#162c4a" /><path d="M47 83c1-19 8-30 18-30 11 0 19 12 20 30Z" fill="#6552e5" /><path d="m49 64-13-7-4 6 16 13" fill="#f0a47d" stroke="#334155" strokeWidth="1.5" /><path d="M68 51c-1 5-4 8-8 8" {...shared} stroke="#334155" />
  </svg>;
  if (step === 2) return <svg viewBox="0 0 140 100" className="h-full w-full" aria-hidden="true">
    <circle cx="43" cy="31" r="14" fill="#e69a74" /><path d="M30 30c1-13 7-18 16-16 7 1 11 6 10 15l-7-6c-5 3-10 4-17 2Z" fill="#18324f" /><path d="M18 88c0-27 9-43 25-43 14 0 24 16 25 43Z" fill="#614fe2" />
    <circle cx="97" cy="38" r="13" fill="#d88b68" /><path d="M84 38c-1-12 5-19 13-19 10 0 16 9 13 22l-5-9c-8 3-13 1-18-2Z" fill="#132f4e" /><path d="M75 88c1-24 9-38 23-38s23 14 24 38Z" fill="#b272d1" />
    <path d="m54 65 17 8 16-9 7 7-21 14-24-11Z" fill="#e89b75" stroke="#334155" strokeWidth="1.5" /><path d="M40 32h8M44 28v8M91 39c3 2 7 2 10 0" {...shared} stroke="#334155" />
  </svg>;
  return <svg viewBox="0 0 140 100" className="h-full w-full" aria-hidden="true">
    <path d="M22 75h79l9 10H13Z" fill="#9aa8ba" stroke="#475569" strokeWidth="2" /><rect x="24" y="27" width="75" height="49" rx="4" fill="#263f60" /><rect x="30" y="33" width="63" height="37" rx="2" fill="#f7f5ff" />
    <circle cx="62" cy="46" r="8" fill="#da8f6d" /><path d="M54 47c-1-8 3-12 9-12 7 0 10 6 8 13l-4-6c-5 2-8 1-11-1Z" fill="#17314e" /><path d="M46 69c1-10 6-16 16-16s15 6 16 16Z" fill="#8d78ec" />
    <path d="M81 53h8M81 59h8" stroke="#a5b4fc" strokeWidth="2" />
    <rect x="82" y="13" width="44" height="29" rx="4" fill="#fff" stroke="#64748b" strokeWidth="2" /><path d="M82 22h44" stroke="#6958e8" strokeWidth="5" /><path d="M91 9v9M117 9v9" stroke="#64748b" strokeWidth="3" strokeLinecap="round" /><path d="m94 32 4 4 9-10" {...shared} stroke="#6958e8" />
  </svg>;
};

export default StepIllustration;
