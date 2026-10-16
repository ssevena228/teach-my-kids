import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import PublicLayout from "../layouts/public/PublicLayout.jsx";
import ProtectedAdminRoute from "./ProtectedAdminRoute.jsx";
import ProtectedPortalRoute from "./ProtectedPortalRoute.jsx";

const Home = lazy(() => import("../pages/public/Home.jsx"));
const About = lazy(() => import("../pages/public/About.jsx"));
const Subjects = lazy(() => import("../pages/public/Subjects.jsx"));
const SubjectDetails = lazy(() => import("../pages/public/SubjectDetails.jsx"));
const Contact = lazy(() => import("../pages/public/Contact.jsx"));
const Career = lazy(() => import("../pages/public/Career.jsx"));
const TutorProfile = lazy(() => import("../pages/public/TutorProfile.jsx"));
const Policy = lazy(() => import("../pages/public/Policy.jsx"));
const NotFound = lazy(() => import("../pages/public/NotFound.jsx"));
const Login = lazy(() => import("../pages/auth/Login.jsx"));
const PortalLogin = lazy(() => import("../pages/portal/PortalLogin.jsx"));
const PortalActivate = lazy(() => import("../pages/portal/PortalActivate.jsx"));
const PortalDashboard = lazy(() => import("../pages/portal/PortalDashboard.jsx"));
const PortalAssignments = lazy(() => import("../pages/portal/PortalAssignments.jsx"));
const PortalSecurity = lazy(() => import("../pages/portal/PortalSecurity.jsx"));
const PortalLayout = lazy(() => import("../layouts/portal/PortalLayout.jsx"));

const AdminLayout = lazy(() => import("../layouts/admin/AdminLayout.jsx"));
const FinancialManagement = lazy(() => import("../pages/admin/FinancialManagement.jsx"));
const Dashboard = lazy(() => import("../pages/admin/Dashboard.jsx"));
const Students = lazy(() => import("../pages/admin/Students.jsx"));
const Teachers = lazy(() => import("../pages/admin/Teachers.jsx"));
const AdminSubjects = lazy(() => import("../pages/admin/Subjects.jsx"));
const Queries = lazy(() => import("../pages/admin/Queries.jsx"));
const Assignments = lazy(() => import("../pages/admin/Assignments.jsx"));
const Reviews = lazy(() => import("../pages/admin/Reviews.jsx"));
const AdminAboutUs = lazy(() => import("../pages/admin/AboutUs.jsx"));
const Settings = lazy(() => import("../pages/admin/Settings.jsx"));

const RouteFallback = () => (
  <div className="grid min-h-[40vh] place-items-center" role="status" aria-live="polite">
    <span className="text-sm font-medium text-slate-500">Loading…</span>
  </div>
);

const AppRoutes = () => (
  <Suspense fallback={<RouteFallback />}>
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/subjects" element={<Subjects />} />
        <Route path="/subjects/:subjectId" element={<SubjectDetails />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/career" element={<Career />} />
        <Route path="/tutors/:tutorId" element={<TutorProfile />} />
        <Route path="/privacy-policy" element={<Policy type="privacy" />} />
        <Route path="/terms" element={<Policy type="terms" />} />
        <Route path="/refund-policy" element={<Policy type="cancellation" />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="/login" element={<Login />} />
      <Route path="/portal/login" element={<PortalLogin />} />
      <Route path="/portal/activate" element={<PortalActivate />} />
      <Route element={<ProtectedPortalRoute />}><Route path="/portal" element={<PortalLayout />}><Route index element={<Navigate to="dashboard" replace />} /><Route path="dashboard" element={<PortalDashboard />} /><Route path="assignments" element={<PortalAssignments />} /><Route path="security" element={<PortalSecurity />} /></Route></Route>

      <Route element={<ProtectedAdminRoute />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="finance" element={<FinancialManagement />} />
          <Route path="students" element={<Students />} />
          <Route path="teachers" element={<Teachers />} />
          <Route path="subjects" element={<AdminSubjects />} />
          <Route path="queries" element={<Queries />} />
          <Route path="assignments" element={<Assignments />} />
          <Route path="reviews" element={<Reviews />} />
          <Route path="about-us" element={<AdminAboutUs />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Route>
    </Routes>
  </Suspense>
);

export default AppRoutes;
