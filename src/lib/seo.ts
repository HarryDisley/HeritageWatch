// Shared helpers for search-engine and social-share metadata.
export const SITE_URL = "https://www.standingatlas.org";
export const SITE_NAME = "Standing";

// Trim text to a length, cutting at a word boundary and adding an ellipsis.
export function truncate(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 80 ? lastSpace : cut.length).trimEnd()}…`;
}

// Open Graph + Twitter tags for one page. In Next.js a page's `openGraph`
// REPLACES the layout's (it is not merged), so every page that sets its own
// must repeat the site name - this helper keeps that in one place.
export function shareMeta(title: string, description: string, path: string) {
  return {
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE_NAME,
      type: "website" as const,
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image" as const,
      title,
      description,
    },
  };
}
