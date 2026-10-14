import { useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useSiteSettings } from "../../../features/site-settings/hooks/useSiteSettings.js";
import { imageUrl } from "../../../utils/media.js";

const navItems = [
  { name: "Home", path: "/" },
  { name: "About Us", path: "/about" },
  { name: "Subjects", path: "/subjects" },
  { name: "Career", path: "/career" },
  { name: "Contact Us", path: "/contact" },
];

const digitsOnly = (value) => String(value || "").replace(/\D/g, "");
const whatsappNumber = (value) => {
  const digits = digitsOnly(value);
  return digits.length === 10 ? `91${digits}` : digits;
};

const PhoneIcon = () => <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2.1z" /></svg>;
const WhatsAppIcon = () => <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.8-.9L3 20.5l1.5-5a8.5 8.5 0 1 1 16.5-4z" /><path d="M9 8.5c.5 3 2 4.5 5 5" /></svg>;

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const siteSettings = useSiteSettings();
  const toggleRef = useRef(null);
  const menuRef = useRef(null);
  const phone = digitsOnly(siteSettings.phone);
  const whatsapp = whatsappNumber(siteSettings.whatsapp);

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
            {siteSettings.logoUrl
              ? <span className="flex h-12 max-w-24 shrink-0 items-center sm:max-w-40 md:max-w-52"><img src={imageUrl(siteSettings.logoUrl)} alt={`${siteSettings.brandName} logo`} className="h-full w-auto max-w-full object-contain" /></span>
              : <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-violet to-brand-primary text-xl font-black text-white shadow-lg shadow-indigo-200">G</span>}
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
            <div className="flex items-center gap-2" aria-label="Quick contact actions">
              {whatsapp && <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${siteSettings.whatsapp}`} title="Open WhatsApp" className="grid h-11 w-11 place-items-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-600 transition hover:scale-105 hover:border-emerald-300 hover:bg-emerald-100 focus:outline-none focus:ring-4 focus:ring-emerald-100"><WhatsAppIcon /></a>}
              {phone && <a href={`tel:${phone}`} aria-label={`Call ${siteSettings.phone}`} title="Call now" className="grid h-11 w-11 place-items-center rounded-full border border-brand-primary/20 bg-brand-primary/10 text-brand-primary transition hover:scale-105 hover:border-brand-primary/30 hover:bg-brand-primary/15 focus:outline-none focus:ring-4 focus:ring-brand-primary/10"><PhoneIcon /></a>}
            </div>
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
              <div className="flex items-center justify-center gap-3" aria-label="Quick contact actions">
                {whatsapp && <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" onClick={closeMenu} tabIndex={menuOpen ? 0 : -1} aria-label={`WhatsApp ${siteSettings.whatsapp}`} title="Open WhatsApp" className="grid h-12 w-12 place-items-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-600 shadow-sm transition hover:bg-emerald-100 focus:outline-none focus:ring-4 focus:ring-emerald-100"><WhatsAppIcon /></a>}
                {phone && <a href={`tel:${phone}`} onClick={closeMenu} tabIndex={menuOpen ? 0 : -1} aria-label={`Call ${siteSettings.phone}`} title="Call now" className="grid h-12 w-12 place-items-center rounded-full border border-brand-primary/20 bg-brand-primary/10 text-brand-primary shadow-sm transition hover:bg-brand-primary/15 focus:outline-none focus:ring-4 focus:ring-brand-primary/10"><PhoneIcon /></a>}
              </div>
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
