import { Navigate, Route, Routes } from "react-router-dom";

// Public Layout
import PublicLayout from "../layouts/public/PublicLayout.jsx";

// Public Pages
import Home from "../pages/public/Home";
import About from "../pages/public/About";
import Subjects from "../pages/public/Subjects";
import SubjectDetails from "../pages/public/SubjectDetails";
import Contact from "../pages/public/Contact";
import Career from "../pages/public/Career";
import TutorProfile from "../pages/public/TutorProfile";
import Policy from "../pages/public/Policy";

// Admin Layout
import AdminLayout from "../layouts/admin/AdminLayout.jsx";

// Admin Pages
import Dashboard from "../pages/admin/Dashboard";
import Students from "../pages/admin/Students";
import Teachers from "../pages/admin/Teachers";
import AdminSubjects from "../pages/admin/Subjects";
import Queries from "../pages/admin/Queries";
import Assignments from "../pages/admin/Assignments";
import Reviews from "../pages/admin/Reviews";
import Settings from "../pages/admin/Settings";
import Login from "../pages/auth/Login";
import ProtectedAdminRoute from "./ProtectedAdminRoute";

const AppRoutes = () => {
  return (
    <Routes>

      {/* ================= PUBLIC ROUTES ================= */}

      <Route element={<PublicLayout />}>
        
        <Route path="/" element={<Home />} />

        <Route path="/about" element={<About />} />

        <Route path="/subjects" element={<Subjects />} />

        <Route
          path="/subjects/:subjectId"
          element={<SubjectDetails />}
        />

        <Route path="/contact" element={<Contact />} />

        <Route path="/career" element={<Career />} />
        <Route path="/tutors/:tutorId" element={<TutorProfile />} />
        <Route path="/privacy-policy" element={<Policy type="privacy" />} />
        <Route path="/terms" element={<Policy type="terms" />} />
        <Route path="/refund-policy" element={<Policy type="cancellation" />} />

      </Route>

      <Route path="/login" element={<Login />} />


      {/* ================= ADMIN ROUTES ================= */}

      <Route element={<ProtectedAdminRoute />}>
        <Route path="/admin" element={<AdminLayout />}>

        {/* /admin */}
        <Route index element={<Dashboard />} />

        {/* /admin/students */}
        <Route path="students" element={<Students />} />

        {/* /admin/teachers */}
        <Route path="teachers" element={<Teachers />} />

        {/* /admin/subjects */}
        <Route path="subjects" element={<AdminSubjects />} />

        {/* /admin/queries */}
        <Route path="queries" element={<Queries />} />

        {/* /admin/assignments */}
        <Route path="assignments" element={<Assignments />} />

        {/* /admin/reviews */}
        <Route path="reviews" element={<Reviews />} />

        {/* /admin/settings */}
        <Route path="settings" element={<Settings />} />

        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />

    </Routes>
  );
};

export default AppRoutes;
