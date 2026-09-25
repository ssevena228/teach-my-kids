const Heading = ({ eyebrow, title, children }) => <div className="max-w-2xl"><p className="gw-eyebrow">{eyebrow}</p><h2 className="gw-title">{title}</h2>{children && <p className="mt-4 text-sm leading-7 text-slate-600 sm:text-base">{children}</p>}</div>;

export default Heading;
