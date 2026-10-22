import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export default function ToastViewport() {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = (id) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  };

  useEffect(() => {
    const pending = timers.current;
    const receive = ({ detail }) => {
      const id = crypto.randomUUID();
      setToasts((current) => [...current, { ...detail, id }]);
      pending.set(id, setTimeout(() => {
        pending.delete(id);
        setToasts((current) => current.filter((toast) => toast.id !== id));
      }, 10_000));
    };
    window.addEventListener("app-toast", receive);
    return () => {
      window.removeEventListener("app-toast", receive);
      pending.forEach(clearTimeout);
      pending.clear();
    };
  }, []);

  return createPortal(
    <div aria-label="Notifications" className="pointer-events-none fixed right-4 top-4 z-[1000] flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm flex-col gap-3 overflow-y-auto sm:right-6 sm:top-6">
      {toasts.map(({ id, text, type }) => {
        const isError = type === "error";
        return <div key={id} role={isError ? "alert" : "status"} aria-atomic="true" className={`pointer-events-auto flex items-start gap-3 rounded-2xl border bg-white p-4 shadow-lg shadow-slate-900/10 ${isError ? "border-red-200" : "border-emerald-200"}`}>
          <span aria-hidden="true" className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-bold ${isError ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>{isError ? "!" : "✓"}</span>
          <div className="min-w-0 flex-1"><p className={`text-sm font-bold ${isError ? "text-red-700" : "text-emerald-700"}`}>{isError ? "Something went wrong" : "Success"}</p><p className="mt-1 break-words text-sm leading-5 text-slate-600">{text}</p></div>
          <button type="button" onClick={() => dismiss(id)} aria-label="Dismiss notification" className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-indigo-600">×</button>
        </div>;
      })}
    </div>, document.body,
  );
}
