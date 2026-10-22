import { policyFields } from "../../features/homepage/policy-content.js";
import PolicyContent from "../../features/homepage/components/PolicyContent.jsx";
import { useSiteSettings } from "../../features/site-settings/hooks/useSiteSettings.js";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getApiError } from "../../services/api.js";
import { getHomepage } from "../../features/homepage/api.js";
const titles = { privacy: "Privacy Policy", terms: "Terms & Conditions", cancellation: "Refund / Cancellation Policy" };
const privacyFallback = `{brandName} processes registration, enquiry and contact information only to provide tuition services, manage tutor applications and respond to requests.

Google Drive integration
Only an authenticated administrator can connect a Google account. The application uses the limited Google Drive drive.file permission to create and manage its own Brand name/image and Brand name/CV folders and the files uploaded through this website. It cannot browse or access unrelated files in the connected Drive.

The application stores an encrypted Google OAuth refresh token in its private database so uploads and authorized downloads continue securely. It never receives or stores the Google account password. Google user data and uploaded files are used only for the storage functionality shown in the admin panel; they are not sold or used for advertising.

The administrator can disconnect the Google account from Admin Settings or revoke access from the Google Account permissions page. Files already stored in Drive remain subject to the connected account's retention controls.

We use reasonable security controls and disclose information only to service providers needed to operate the platform, when required by law, or to protect users and the service. Contact us through the Contact page for privacy questions or data requests.`;
export default function Policy({ type }) {
  const { brandName } = useSiteSettings();
  const [policies, setPolicies] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { getHomepage().then(({ data }) => setPolicies(data.content.policies || {})).catch((error) => setError(getApiError(error, "Unable to load this page."))); }, []);
  const saved = policyFields(policies?.[type]);
  const hasContent = (saved.mode === "html" ? saved.html : saved.text).trim().length > 0;
  const content = hasContent ? saved : (type === "privacy" ? privacyFallback : "");
  if (!error && policies !== null && hasContent && saved.mode === "html") {
    return <section aria-label={titles[type]} className="w-full min-w-0"><PolicyContent key={type} value={saved} brandName={brandName} title={titles[type]} /></section>;
  }
  return <section className="gw-section gw-wrap"><div className="max-w-3xl"><p className="gw-eyebrow">{brandName}</p><h1 className="gw-title">{titles[type]}</h1>{error ? <p role="alert" className="mt-8">{error}</p> : policies === null ? <p className="mt-8">Loading…</p> : content ? <div className="mt-8"><PolicyContent value={content} brandName={brandName} title={titles[type]} /></div> : <p className="mt-8 leading-8 text-slate-600">This policy has not been published yet. Please <Link to="/contact" className="text-indigo-600 underline">contact our team</Link> for the applicable information before making a booking or payment.</p>}</div></section>;
}
