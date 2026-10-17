import { useEffect, useRef } from "react";

export default function useInlineEditorFocus(open, editorKey, ready = true) {
  const sectionRef = useRef(null);
  const editorRef = useRef(null);
  const returnTarget = useRef(null);
  const focusedEditor = useRef(null);

  const rememberTrigger = (event) => {
    returnTarget.current = event.currentTarget.dataset.focusReturn;
  };

  useEffect(() => {
    if (!open && (!ready || !returnTarget.current)) return;
    if (open && focusedEditor.current?.element === editorRef.current && focusedEditor.current?.key === editorKey) return;
    const frame = requestAnimationFrame(() => {
      if (open) {
        const editor = editorRef.current;
        focusedEditor.current = { element: editor, key: editorKey };
        const field = editor?.querySelector('input:not([type="hidden"]):not([type="checkbox"]):not([type="file"]):not([tabindex="-1"]):not(:disabled), textarea:not(:disabled), button[role="combobox"]:not(:disabled)');
        field?.focus({ preventScroll: true });
        editor?.scrollIntoView({ block: "start", behavior: "smooth" });
      } else {
        const section = sectionRef.current;
        const trigger = Array.from(section?.querySelectorAll("[data-focus-return]") || [])
          .find((button) => button.dataset.focusReturn === returnTarget.current);
        const target = trigger || section;
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ block: "center", behavior: "smooth" });
        returnTarget.current = null;
        focusedEditor.current = null;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [open, editorKey, ready]);

  return { sectionRef, editorRef, rememberTrigger };
}
