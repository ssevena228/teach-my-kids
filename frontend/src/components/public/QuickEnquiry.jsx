import StudentEnquiryForm from "./StudentEnquiryForm.jsx";

export default function QuickEnquiry({ selection = {} }) {
  const selectedSubject = selection.subject?.trim();

  return <div id="enquiry" className="gw-enquiry scroll-mt-28">
    <div className="flex items-center justify-between gap-3"><span className="gw-eyebrow">{selectedSubject ? `${selectedSubject} tutor request` : "Student enquiry"}</span><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">Quick enquiry</span></div>
    <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-950">{selectedSubject ? `Find a ${selectedSubject} tutor.` : "Tell us about the student."}</h2>
    <p className="mt-2 text-sm leading-6 text-slate-500">Share the student&apos;s details and preferences. Our team will contact you to discuss tutor availability.</p>
    <div className="mt-6"><StudentEnquiryForm selection={selection} /></div>
  </div>;
}
