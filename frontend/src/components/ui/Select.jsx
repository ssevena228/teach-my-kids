import { Children, Fragment, isValidElement, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

const optionText = (children) => Children.toArray(children).map((child) => {
  if (typeof child === "string" || typeof child === "number") return String(child);
  return isValidElement(child) ? optionText(child.props.children) : "";
}).join("");

const collectOptions = (children) => {
  const options = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (child.type === Fragment) {
      options.push(...collectOptions(child.props.children));
      return;
    }
    if (child.type !== "option") return;
    const label = optionText(child.props.children);
    options.push({
      disabled: Boolean(child.props.disabled),
      label,
      value: String(child.props.value ?? label),
    });
  });
  return options;
};

const menuPosition = (trigger) => {
  const rect = trigger.getBoundingClientRect();
  const edge = 8;
  const maxHeight = Math.min(280, window.innerHeight - edge * 2);
  const roomBelow = window.innerHeight - rect.bottom - edge;
  const openAbove = roomBelow < Math.min(220, maxHeight) && rect.top > roomBelow;
  const width = Math.min(Math.max(rect.width, 160), window.innerWidth - edge * 2);
  const left = Math.min(Math.max(rect.left, edge), window.innerWidth - width - edge);

  return {
    left,
    maxHeight,
    top: openAbove ? undefined : rect.bottom + 4,
    bottom: openAbove ? window.innerHeight - rect.top + 4 : undefined,
    width,
  };
};

export default function Select({
  children,
  className = "",
  disabled = false,
  name,
  onBlur,
  onChange,
  required = false,
  value,
  ...props
}) {
  const options = useMemo(() => collectOptions(children), [children]);
  const normalizedValue = String(value ?? "");
  const selectedIndex = options.findIndex((option) => option.value === normalizedValue);
  const selected = options[selectedIndex] || options[0];
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(Math.max(selectedIndex, 0));
  const [position, setPosition] = useState(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const listboxId = useId();

  const close = () => setOpen(false);

  const openMenu = () => {
    if (disabled || !buttonRef.current) return;
    setPosition(menuPosition(buttonRef.current));
    setActiveIndex(Math.max(selectedIndex, options.findIndex((option) => !option.disabled), 0));
    setOpen(true);
  };

  const choose = (option) => {
    if (option.disabled) return;
    onChange?.({ target: { name, value: option.value }, currentTarget: { name, value: option.value } });
    close();
    buttonRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (event) => {
      if (!buttonRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) close();
    };
    const handleResize = () => close();
    const handleScroll = (event) => {
      if (menuRef.current?.contains(event.target)) return;
      close();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !menuRef.current) return;
    menuRef.current.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  const move = (direction) => {
    if (!options.length) return;
    let next = activeIndex;
    do next = (next + direction + options.length) % options.length;
    while (options[next].disabled && next !== activeIndex);
    setActiveIndex(next);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape") { close(); return; }
    if (event.key === "Tab") { close(); return; }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) openMenu();
      else move(event.key === "ArrowDown" ? 1 : -1);
      return;
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      if (!open) openMenu();
      const indexes = options.map((option, index) => option.disabled ? -1 : index).filter((index) => index >= 0);
      setActiveIndex(event.key === "Home" ? indexes[0] : indexes[indexes.length - 1]);
      return;
    }
    if ((event.key === "Enter" || event.key === " ") && open) {
      event.preventDefault();
      if (options[activeIndex]) choose(options[activeIndex]);
    }
  };

  return <span data-validation-control className="relative block min-w-0">
    <button
      {...props}
      ref={buttonRef}
      type="button"
      role="combobox"
      aria-controls={listboxId}
      aria-expanded={open}
      aria-haspopup="listbox"
      aria-required={required || undefined}
      disabled={disabled}
      className={`${className} flex items-center justify-between gap-3 text-left`}
      onBlur={onBlur}
      onClick={() => open ? close() : openMenu()}
      onKeyDown={handleKeyDown}
    >
      <span className="min-w-0 truncate">{selected?.label || "Select"}</span>
      <span className={`shrink-0 text-[0.7em] transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true">▼</span>
    </button>
    {(name || required) && <input className="pointer-events-none absolute h-px w-px opacity-0" name={name} value={normalizedValue} required={required} disabled={disabled} onChange={() => {}} tabIndex={-1} aria-label="Selected option" />}
    {open && position && createPortal(
      <div
        ref={menuRef}
        id={listboxId}
        role="listbox"
        aria-activedescendant={`${listboxId}-${activeIndex}`}
        className="fixed z-[1000] overflow-y-auto rounded-lg border border-slate-300 bg-white p-1 text-sm text-slate-900 shadow-xl"
        style={position}
      >
        {options.map((option, index) => <button
          id={`${listboxId}-${index}`}
          key={`${option.value}-${index}`}
          type="button"
          role="option"
          aria-selected={option.value === normalizedValue}
          data-active={index === activeIndex}
          disabled={option.disabled}
          className={`block w-full rounded-md px-3 py-2 text-left leading-5 disabled:cursor-not-allowed disabled:text-slate-400 ${index === activeIndex ? "bg-indigo-50 text-indigo-800" : "hover:bg-slate-50"} ${option.value === normalizedValue ? "font-semibold" : ""}`}
          onMouseEnter={() => !option.disabled && setActiveIndex(index)}
          onClick={() => choose(option)}
        >{option.label}</button>)}
      </div>,
      document.body,
    )}
  </span>;
}
