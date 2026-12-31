import type { Metadata, Viewport } from "next";
import { Anek_Gujarati, Anek_Latin } from "next/font/google";
import localFont from "next/font/local";
import { Footer } from "@/components/Footer";
import { Motion } from "@/components/Motion";
import { Nav } from "@/components/Nav";
import { Wipe } from "@/components/Wipe";
import { league } from "@/data/league";
import { Stage } from "@/stage/Stage";
import "@/styles/base.css";
import "@/styles/parts.css";
import "@/styles/home.css";
import "@/styles/pages.css";

const latin = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-latin", display: "swap" });
const gujarati = Anek_Gujarati({ subsets: ["gujarati"], axes: ["wdth"], variable: "--font-gujarati", display: "swap", preload: false });
/**
 * Anek Gujarati with only the letters of the site's two Gujarati lines: 15 KB
 * where the full face is 540. If those lines change, any new letter is found in
 * the full face above, which is not fetched until one is needed.
 */
const lines = localFont({
  src: "../fonts/anek-gujarati-lines.woff2",
  weight: "100 800",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
  variable: "--font-gujarati-lines",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

const about = `Twelve teams, six weekends of group matches and a final. Fixtures, teams, points table and sponsorship for the ${league.name} in ${league.area}, ${league.city}.`;

export const metadata: Metadata = {
  metadataBase: new URL(league.url),
  title: { default: `${league.name}, ${league.area} ${league.city}`, template: `%s · ${league.name}` },
  description: about,
  openGraph: { title: league.name, description: about, siteName: league.name, locale: "en_IN", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0a1250", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${latin.variable} ${lines.variable} ${gujarati.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to the page</a>
        <Stage />
        <Nav />
        <main id="main">{children}</main>
        <Footer />
        <Wipe />
        <Motion />
      </body>
    </html>
  );
}
