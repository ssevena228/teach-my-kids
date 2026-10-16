export default function SocialIcon({ name }) {
  const platform = name.toLowerCase();
  const common = { viewBox: "0 0 24 24", className: "h-4 w-4 shrink-0", "aria-hidden": true };
  if (platform === "facebook") return <svg {...common} fill="currentColor"><path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5H17V3.9a25 25 0 0 0-2.7-.1c-2.7 0-4.5 1.6-4.5 4.5V10H7v3h2.8v8h3.7Z" /></svg>;
  if (platform === "instagram") return <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>;
  if (platform === "youtube") return <svg {...common} fill="currentColor"><path d="M21.5 7a3 3 0 0 0-2.1-2.1C17.5 4.4 12 4.4 12 4.4s-5.5 0-7.4.5A3 3 0 0 0 2.5 7 31 31 0 0 0 2 12a31 31 0 0 0 .5 5 3 3 0 0 0 2.1 2.1c1.9.5 7.4.5 7.4.5s5.5 0 7.4-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-5 31 31 0 0 0-.5-5ZM10 15.5v-7l6 3.5-6 3.5Z" /></svg>;
  return <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18Z" /></svg>;
}
