import { useEffect } from "react";

// Keep validation feedback in the view layer and preserve native form constraints.
export default function FormValidation() {
  useEffect(() => {
    const pending = new WeakSet();
    const handleInvalid = (event) => {
      const form = event.target.form;
      if (!form) return;
      event.preventDefault();
      form.classList.add("validation-attempted");
      if (pending.has(form)) return;
      pending.add(form);
      queueMicrotask(() => {
        pending.delete(form);
        const invalid = form.querySelector("input:invalid, select:invalid, textarea:invalid");
        if (invalid && window.location.pathname.startsWith("/admin")) {
          const label = invalid.labels?.[0]?.textContent?.split("*")[0]?.trim();
          window.dispatchEvent(new CustomEvent("app-toast", { detail: {
            type: "error", text: `${label ? `${label}: ` : ""}${invalid.validationMessage}`,
          } }));
        }
        const group = invalid?.closest("[data-validation-control]");
        const target = group?.querySelector('button[role="combobox"], summary') || invalid;
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ block: "center", behavior: "smooth" });
      });
    };
    const handleSubmit = (event) => {
      // A valid submission may reset its fields after the request succeeds.
      event.target.classList.remove("validation-attempted");
    };
    document.addEventListener("invalid", handleInvalid, true);
    document.addEventListener("submit", handleSubmit, true);
    return () => {
      document.removeEventListener("invalid", handleInvalid, true);
      document.removeEventListener("submit", handleSubmit, true);
    };
  }, []);

  return null;
}
