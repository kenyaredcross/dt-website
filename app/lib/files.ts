const BASE = process.env.NEXT_PUBLIC_FRAPPE_URL ?? "";

/**
 * Absolute URL for a Frappe file path such as "/files/image (1).png".
 * Each path segment is encoded so names with spaces or parentheses work in
 * both <img src> and CSS url(); slashes are kept.
 */
export function fileUrl(path?: string | null): string {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return `${BASE}${path.split("/").map(encodeURIComponent).join("/")}`;
}

/**
 * Rich text from Frappe's editor links images and attachments as
 * "/files/..." (or "/private/files/..."), relative to the Frappe site. The
 * website runs on a different domain, so point those at the backend.
 */
export function absolutizeFileLinks(html?: string | null): string {
  if (!html) return "";
  return html.replace(/(\s(?:src|href)=["'])(\/(?:private\/)?files\/)/gi, `$1${BASE}$2`);
}
