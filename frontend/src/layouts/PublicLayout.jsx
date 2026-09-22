import { Outlet } from "react-router-dom";
import Navbar from "../components/public/Navbar";
import Footer from "../components/public/Footer";
import FloatingContactActions from "../components/public/FloatingContactActions";
import RouteScroll from "../components/public/RouteScroll";

const PublicLayout = () => {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Navbar />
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
