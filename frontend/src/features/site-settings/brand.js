// Render old saved copy and default copy with the current configured brand.
export const brandText = (text, brandName) => String(text ?? "").replace(/\bGrow\s+Wing\b|\{brandName\}/gi, () => brandName || "Our team");
