import { useEffect, useRef } from "react";

// Adapter for feedback supplied by shared tables, forms, and resource hooks.
export default function ToastMessage({ message, type = "error" }) {
  const previous = useRef("");
  useEffect(() => {
    if (message && message !== previous.current) {
      window.dispatchEvent(new CustomEvent("app-toast", { detail: { text: message, type } }));
    }
    previous.current = message;
  }, [message, type]);
  return null;
}
