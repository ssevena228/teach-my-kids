import { useCallback, useState } from "react";

// Preserve local message state for screens that also use it for loading/error UI.
export default function useToastMessage(initialValue, defaultType = "success") {
  const objectState = typeof initialValue === "object" && initialValue !== null;
  const [message, setMessage] = useState(initialValue);
  const updateMessage = useCallback((value, type = defaultType) => {
    setMessage(objectState && typeof value === "string" ? { type, text: value, message: value } : value);
    const text = typeof value === "string" ? value : value?.text || value?.message;
    if (text) window.dispatchEvent(new CustomEvent("app-toast", {
      detail: { text, type: value?.type || type },
    }));
  }, [defaultType, objectState]);
  return [message, updateMessage];
}
