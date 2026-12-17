import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Great_Vibes, Inter } from "next/font/google";
import { coupleNamesOf, weekdayOf } from "./content";
import { getWedding } from "./lib/supabase";
import "./globals.css";

const script = Great_Vibes({
  variable: "--font-great-vibes",
  subsets: ["latin"],
  weight: "400",
});

const serif = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

// Management pages only. Declared here so menus, which open in a portal on <body>, get it
// too; not preloaded, so guests' phones never download it.
const sans = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  preload: false,
});

/** Titles, descriptions and previews for search engines and shared links. The preview image
 *  itself is app/opengraph-image.tsx. */
export async function generateMetadata(): Promise<Metadata> {
  const wedding = await getWedding();
  const coupleNames = coupleNamesOf(wedding);
  const { first, second } = wedding.couple;
  const venue = wedding.events[0]?.venue;
  const title = `${coupleNames} · Wedding Invitation`;
  const description =
    `You're invited to celebrate the wedding of ${coupleNames} on ${weekdayOf(wedding)}, ` +
    `${wedding.date.display}${venue ? ` at ${venue}` : ""}. ` +
    "See the schedule, venues and dress code, and RSVP online.";
  return {
    metadataBase: new URL(wedding.siteUrl),
    title,
    description,
    applicationName: coupleNames,
    authors: [{ name: first }, { name: second }],
    keywords: [
      coupleNames,
      `${first} and ${second} wedding`,
      `${first} ${second} wedding`,
      "wedding invitation",
      "RSVP",
      ...wedding.hashtags,
    ],
    alternates: { canonical: "/" },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
    openGraph: { title, description, url: "/", siteName: coupleNames, locale: "en_PH", type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** The cream of the invitation, for the browser bar on phones. */
export const viewport: Viewport = { themeColor: "#f8f1e7" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${script.variable} ${serif.variable} ${sans.variable} antialiased`}>
      <body className="bg-cream font-serif text-lg text-taupe">{children}</body>
    </html>
  );
}
