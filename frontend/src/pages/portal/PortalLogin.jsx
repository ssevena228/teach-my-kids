import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAppSelector } from "../../app/hooks.js";
import PortalBrandMark from "../../features/portal/components/PortalBrandMark.jsx";
import PortalLoginForm from "../../features/portal/components/PortalLoginForm.jsx";
import { selectPortal } from "../../features/portal/portalSlice.js";

const roles = [
  { value: "student", title: "Login as Student", description: "Use your TMK-S student ID" },
  { value: "teacher", title: "Login as Teacher", description: "Use your TMK-T teacher ID or email" },
];

const PortalLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { status } = useAppSelector(selectPortal);
  const [role, setRole] = useState(null);
  const destination = location.state?.from?.pathname?.startsWith("/portal/") ? location.state.from.pathname : "/portal/dashboard";

  useEffect(() => { if (status === "authenticated") navigate(destination, { replace: true }); }, [destination, navigate, status]);

  return <main className="grid min-h-screen bg-gradient-to-br from-violet-50 via-white to-indigo-50 px-4 py-10 sm:place-items-center">
    <div className="w-full max-w-md"><Link to="/" className="mb-5 inline-flex text-sm font-semibold text-violet-700">← Return to site</Link><section className="rounded-3xl border border-violet-100 bg-white p-6 shadow-xl shadow-violet-100/70 sm:p-8">
      <PortalBrandMark /><h1 className="mt-5 text-2xl font-bold text-slate-950">Student & teacher portal</h1>
      {!role ? <><p className="mt-2 text-sm leading-6 text-slate-600">Choose your portal to continue.</p><div className="mt-6 grid gap-3">{roles.map((item) => <button key={item.value} type="button" onClick={() => setRole(item.value)} className="rounded-2xl border border-violet-200 bg-violet-50/50 p-4 text-left transition hover:border-violet-400 hover:bg-violet-50 focus:outline-none focus:ring-4 focus:ring-violet-100"><strong className="block text-slate-900">{item.title}</strong><span className="mt-1 block text-xs text-slate-500">{item.description}</span></button>)}</div></> : <><button type="button" onClick={() => setRole(null)} className="mt-3 text-sm font-bold text-violet-700">← Change login type</button><div className="mt-6"><PortalLoginForm role={role} onSuccess={() => navigate(destination, { replace: true })} autoFocus /></div><p className="mt-5 text-center text-xs leading-5 text-slate-500">Access is enabled only after admin approval. Contact support if your invitation has expired.</p></>}
    </section></div>
  </main>;
};

export default PortalLogin;
