import FeaturedProfilesManager from "../../components/admin/FeaturedProfilesManager.jsx";
import SubjectManager from "../../components/admin/SubjectManager.jsx";

const AdminSubjects = () => {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-br from-violet-700 to-indigo-700 p-6 text-white shadow-sm sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-violet-200">Subject management</p>
        <h1 className="mt-2 text-2xl font-bold">Subjects & specializations</h1>
        <p className="mt-2 max-w-2xl text-sm text-violet-100">Control the subjects available across the website and connect specialist teacher profiles to them.</p>
      </div>
      <SubjectManager />
      <FeaturedProfilesManager specialistOnly />
    </div>
  );
};

export default AdminSubjects;
