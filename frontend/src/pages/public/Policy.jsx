import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, getApiError } from "../../services/api.js";
const titles = { privacy: "Privacy Policy", terms: "Terms & Conditions", cancellation: "Refund / Cancellation Policy" };
export default function Policy({ type }) {
  const [policies, setPolicies] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { api.get("/homepage").then(({ data }) => setPolicies(data.content.policies || {})).catch((error) => setError(getApiError(error, "Unable to load this page."))); }, []);
  return <section className="gw-section gw-wrap"><div className="max-w-3xl"><p className="gw-eyebrow">GROW WING</p><h1 className="gw-title">{titles[type]}</h1>{error ? <p role="alert" className="mt-8">{error}</p> : policies === null ? <p className="mt-8">Loading…</p> : policies[type] ? <div className="mt-8 whitespace-pre-wrap leading-8 text-slate-600">{policies[type]}</div> : <p className="mt-8 leading-8 text-slate-600">This policy has not been published yet. Please <Link to="/contact" className="text-indigo-600 underline">contact our team</Link> for the applicable information before making a booking or payment.</p>}</div></section>;
}
