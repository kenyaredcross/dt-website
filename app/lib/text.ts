/**
 * Shorten text to at most `max` characters, cutting at a word boundary and
 * adding an ellipsis. Used for post summaries on cards, where older posts
 * have summaries several paragraphs long.
 */
export function truncate(text: string | null | undefined, max = 180): string {
  const t = (text ?? "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max + 1);
  const space = cut.lastIndexOf(" ");
  const base = space > max * 0.6 ? cut.slice(0, space) : t.slice(0, max);
  return base.replace(/[\s.,;:!?-]+$/, "") + "…";
}
