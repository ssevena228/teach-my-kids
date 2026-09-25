import FeaturedProfilesManager from "../../features/featured-profiles/components/admin/FeaturedProfilesManager.jsx";
import SubjectManager from "../../features/subjects/components/admin/SubjectManager.jsx";
import ClassManager from "../../features/classes/components/admin/ClassManager.jsx";

const AdminSubjects = () => {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-br from-violet-700 to-indigo-700 p-4 text-white shadow-sm sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-violet-200">Academic catalog</p>
        <h1 className="mt-2 text-2xl font-bold">Subjects, classes & specializations</h1>
        <p className="mt-2 max-w-2xl text-sm text-violet-100">Control the subjects and classes available across public and admin forms, and connect specialist teacher profiles to subjects.</p>
      </div>
      <SubjectManager />
      <ClassManager />
      <FeaturedProfilesManager specialistOnly />
    </div>
  );
};

export default AdminSubjects;
