import type { Metadata, Viewport } from "next";
import { Newsreader, Hanken_Grotesk } from "next/font/google";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import { SITE_URL, SITE_NAME } from "@/lib/seo";

// Two typefaces with clearly different jobs:
//  - Newsreader (serif): headings and long-form reading. Made for reading
//    on screens, and has the quiet authority of a printed atlas.
//  - Hanken Grotesk (sans): the interface - filters, labels, tables, badges.
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
  display: "swap",
});

const DESCRIPTION =
  "Standing is an open-source atlas of heritage, law and state commitments: threats to cultural heritage sites, the treaties countries have joined, and the cases that test them.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Standing: an atlas of heritage, law and state commitments",
    template: "%s | Standing",
  },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    title: "Standing: an atlas of heritage, law and state commitments",
    description: DESCRIPTION,
    url: "/",
    siteName: SITE_NAME,
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Standing: an atlas of heritage, law and state commitments",
    description: DESCRIPTION,
  },
};

export const viewport: Viewport = {
  themeColor: "#0f302d",
};

// Structured data tells search engines what the site is, in a format they
// read directly (JSON-LD) instead of guessing from the page.
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: SITE_URL,
  description: DESCRIPTION,
  inLanguage: "en",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${hanken.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <SiteHeader />
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
