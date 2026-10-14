import { Outlet } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import FloatingContactActions from "./components/FloatingContactActions.jsx";
import RouteScroll from "./components/RouteScroll.jsx";
import JobTicker from "./components/JobTicker.jsx";

const PublicLayout = () => {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Navbar />
      <JobTicker />
      <RouteScroll />

      <main className="flex-1">
        <Outlet />
      </main>

      <Footer />
      <FloatingContactActions />
    </div>
  );
};

export default PublicLayout;
