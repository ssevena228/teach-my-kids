import { useEffect } from "react";
import { useLocation } from "react-router-dom";
export default function RouteScroll() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const element = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
      if (element) element.scrollIntoView({ behavior: "instant" });
      else if (!hash) window.scrollTo({ top: 0, behavior: "instant" });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [pathname, hash]);
  return null;
}
