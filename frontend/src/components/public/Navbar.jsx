import { useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useSiteSettings } from "../../hooks/useSiteSettings.js";

const navItems = [
  { name: "Home", path: "/" },
  { name: "About Us", path: "/about" },
  { name: "Subjects", path: "/subjects" },
  { name: "Career", path: "/career" },
  { name: "Contact Us", path: "/contact" },
];

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const siteSettings = useSiteSettings();
  const toggleRef = useRef(null);
  const menuRef = useRef(null);

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    const desktopQuery = window.matchMedia("(min-width: 768px)");
    const focusable = () => [...menuRef.current.querySelectorAll("a[href], button:not([disabled])")];
    document.body.style.overflow = "hidden";
    window.requestAnimationFrame(() => focusable()[0]?.focus());

    const handleDesktopChange = (event) => {
      if (event.matches) setMenuOpen(false);
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        toggleRef.current?.focus();
        return;
      }

      if (event.key !== "Tab") return;
      const items = focusable();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    desktopQuery.addEventListener("change", handleDesktopChange);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      desktopQuery.removeEventListener("change", handleDesktopChange);
    };
  }, [menuOpen]);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-brand-muted/15 bg-brand-surface/90 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" onClick={closeMenu} className="gw-navbar-logo flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-brand-violet to-brand-primary text-xl font-black text-white shadow-lg shadow-indigo-200">G</span>
            <span className="leading-tight">
              <span className="block text-xl font-black tracking-tight text-brand-text">{siteSettings.brandName}</span>
              <span className="block text-[10px] font-bold uppercase tracking-[.2em] text-brand-muted">Learn · Grow · Achieve</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-2 md:flex" aria-label="Primary navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `rounded-full px-4 py-2 text-sm font-semibold transition ${
                  isActive ? "bg-brand-primary/10 text-brand-primary" : "text-brand-muted hover:bg-brand-muted/10 hover:text-brand-text"
                }`}
              >
                {item.name}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <a href={`tel:${siteSettings.phone}`} className="inline-flex items-center gap-2 rounded-full border border-brand-muted/20 bg-brand-surface px-4 py-2.5 text-sm font-semibold text-brand-text transition hover:border-brand-primary/30 hover:text-brand-primary">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-primary/10 text-brand-primary"><i className="fas fa-phone" /></span>
              Call now
            </a>
            <Link to="/contact" className="gw-button rounded-full px-5 py-2.5">
              <i className="fas fa-calendar-check" /> Request a tutor
            </Link>
          </div>

          <button
            ref={toggleRef}
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            className={`gw-menu-toggle relative z-10 flex h-12 w-12 flex-col items-center justify-center gap-1.5 rounded-xl border border-brand-muted/20 bg-brand-surface shadow-sm md:hidden ${menuOpen ? "is-active" : ""}`}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          >
            <span className="gw-menu-line gw-menu-line-top" />
            <span className="gw-menu-line gw-menu-line-middle" />
            <span className="gw-menu-line gw-menu-line-bottom" />
          </button>
        </div>
      </header>

      <button
        type="button"
        className={`gw-menu-backdrop md:hidden ${menuOpen ? "is-active" : ""}`}
        onClick={closeMenu}
        tabIndex={menuOpen ? 0 : -1}
        aria-label="Close navigation menu"
      />

      <div className="gw-menu-perspective fixed inset-x-0 top-24 z-50 flex justify-center px-4 md:hidden">
        <nav
          id="mobile-navigation"
          ref={menuRef}
          className={`gw-mobile-menu-panel w-full max-w-md overflow-hidden rounded-2xl border ${menuOpen ? "is-open" : ""}`}
          aria-label="Mobile navigation"
          aria-hidden={!menuOpen}
        >
          <div className="flex flex-col gap-1 p-4">
            {navItems.map((item, index) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={closeMenu}
                tabIndex={menuOpen ? 0 : -1}
                style={{ "--menu-item-index": index }}
                className={({ isActive }) => `gw-mobile-menu-item block rounded-xl px-4 py-3.5 text-base font-semibold ${
                  isActive ? "is-current font-bold text-brand-primary" : "text-brand-muted hover:bg-brand-muted/10 hover:text-brand-text"
                }`}
              >
                {item.name}
              </NavLink>
            ))}
          </div>

          <div className="gw-mobile-menu-item border-t border-brand-muted/15 bg-brand-background/70 p-4 pt-3" style={{ "--menu-item-index": navItems.length }}>
            <div className="flex flex-col gap-3">
              <a
                href={`tel:${siteSettings.phone}`}
                onClick={closeMenu}
                tabIndex={menuOpen ? 0 : -1}
                className="gw-mobile-call inline-flex w-full items-center justify-center gap-2 rounded-xl border border-brand-muted/20 bg-brand-surface px-4 py-3.5 text-sm font-bold text-brand-text shadow-sm"
              >
                <i className="fas fa-phone text-brand-cyan" /> Call now
              </a>
              <Link
                to="/contact"
                onClick={closeMenu}
                tabIndex={menuOpen ? 0 : -1}
                className="gw-mobile-request inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-bold text-brand-text"
              >
                <i className="fas fa-calendar-check" /> Request a tutor
              </Link>
            </div>
          </div>
        </nav>
      </div>
    </>
  );
};

export default Navbar;
