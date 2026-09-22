import { useEffect } from "react";
import { checkSession, expireSession } from "./features/auth/authSlice.js";
import { useAppDispatch } from "./app/hooks.js";
import AppRoutes from "./routes/AppRoutes.jsx";

function App() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(checkSession());
  }, [dispatch]);

  useEffect(() => {
    const handleExpiredSession = () => dispatch(expireSession());
    window.addEventListener("admin-session-expired", handleExpiredSession);
    return () => window.removeEventListener("admin-session-expired", handleExpiredSession);
  }, [dispatch]);

  return <AppRoutes />;
}

export default App;
