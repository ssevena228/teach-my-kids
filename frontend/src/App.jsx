import { useEffect } from "react";
import { checkSession, expireSession } from "./features/auth/authSlice.js";
import { checkPortalSession, expirePortalSession } from "./features/portal/portalSlice.js";
import { useAppDispatch } from "./app/hooks.js";
import AppRoutes from "./routes/AppRoutes.jsx";
import SiteMetadata from "./features/site-settings/components/SiteMetadata.jsx";
import FormValidation from "./components/ui/FormValidation.jsx";

import ToastViewport from "./components/ui/toast/ToastViewport.jsx";

function App() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(checkSession());
    dispatch(checkPortalSession());
  }, [dispatch]);

  useEffect(() => {
    const handleExpiredSession = () => dispatch(expireSession());
    const handleExpiredPortalSession = () => dispatch(expirePortalSession());
    window.addEventListener("admin-session-expired", handleExpiredSession);
    window.addEventListener("portal-session-expired", handleExpiredPortalSession);
    return () => { window.removeEventListener("admin-session-expired", handleExpiredSession); window.removeEventListener("portal-session-expired", handleExpiredPortalSession); };
  }, [dispatch]);

  return <><ToastViewport /><SiteMetadata /><FormValidation /><AppRoutes /></>;
}

export default App;
