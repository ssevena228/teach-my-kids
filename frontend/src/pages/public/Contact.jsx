import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getSiteSettings } from "../../features/site-settings/api.js";
import StudentEnquiryForm from "../../features/students/components/public/StudentEnquiryForm.jsx";

import TeacherRegistrationForm from "../../features/tutors/components/public/TeacherRegistrationForm.jsx";
import ContactPanel from "../../features/enquiries/components/public/ContactPanel.jsx";
import ContactIcon from "../../features/enquiries/components/public/ContactIcon.jsx";

const defaultSettings = {
  brandName: "Grow Wing", supportHeading: "We're Here to Help",
  supportText: "Reach out through any channel — our team responds fast, every day of the week.",
  phone: "6387488141", whatsapp: "6387488141", email: "info@growingtuition.in",
  location: "Gomti Nagar, Lucknow, Uttar Pradesh",
  responseHours: [{ label: "Mon – Sat", hours: "9 AM – 8 PM" }, { label: "Sunday", hours: "10 AM – 5 PM" }],
  averageResponse: "Average response within 2 hours", socialLinks: {},
};

const Contact = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [role, setRole] = useState(searchParams.get("role") === "teacher" ? "teacher" : "student");
  const [settings, setSettings] = useState(defaultSettings);
  const studentSelection = {
    classGrade: searchParams.get("classGrade") || "",
    subject: searchParams.get("subject") || "",
    location: searchParams.get("location") || "",
    tutorId: searchParams.get("tutorId") || "",
    tutorName: searchParams.get("tutorName") || "",
  };
  const selectRole = (nextRole) => {
    setRole(nextRole);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("role", nextRole);
    setSearchParams(nextParams, { replace: true });
  };
  useEffect(() => { getSiteSettings().then(({ data }) => setSettings(data.settings)).catch(() => {}); }, []);
  return (
    <section className="bg-[radial-gradient(circle_at_top_left,#f3e8ff,transparent_32%),linear-gradient(to_bottom,#faf7ff,#f8fafc)] px-4 py-10 sm:px-6 lg:py-16">
      <div className="mx-auto grid max-w-7xl items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(330px,.75fr)]">
        <div className="rounded-[28px] border border-violet-100 bg-white p-5 shadow-[0_30px_80px_-30px_rgba(124,58,237,0.26)] sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-100 text-violet-700"><ContactIcon name="user" className="h-5 w-5" /></span>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-violet-500">We reply fast</div>
              <div className="text-sm text-slate-600">Admissions & tutoring support</div>
            </div>
          </div>

          <h1 className="text-3xl font-extrabold leading-[1.12] tracking-[-.045em] text-slate-950 sm:text-4xl">Get in <span className="text-violet-700">Touch</span></h1>
          <p className="mt-2 text-sm text-slate-600">Fill in your details and we'll call you back shortly.</p>

          <div className="mt-7 border-b border-slate-100 pb-6">
            <div className="mb-3 text-xs font-bold uppercase tracking-[.15em] text-violet-600">Choose registration type</div>
            <div className="grid grid-cols-2 gap-3">{[["student", "Add Student", "user"], ["teacher", "Add Teacher", "teacher"]].map(([value, label, icon]) => <button key={value} type="button" onClick={() => selectRole(value)} className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-4 text-sm font-semibold transition ${role === value ? "border-violet-500 bg-violet-50 text-violet-700 shadow-md shadow-violet-100" : "border-slate-200 text-slate-600 hover:border-violet-200"}`}><ContactIcon name={icon} />{label}</button>)}</div>
          </div>

          <div className="mt-6">
            <div className="mb-5 text-xs font-bold uppercase tracking-[.15em] text-violet-600">{role === "student" ? "Student details" : "Tutor details"}</div>
            {role === "student" ? <StudentEnquiryForm selection={studentSelection} /> : <TeacherRegistrationForm initialSubject={studentSelection.subject} />}
          </div>

          <p className="mt-4 text-center text-xs text-slate-500">🔒 Your details are private and used only to process your enquiry.</p>
        </div>

        <ContactPanel settings={settings} />
      </div>
    </section>
  );
};

export default Contact;
