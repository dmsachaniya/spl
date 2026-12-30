import type { Metadata, Viewport } from "next";
import { Anek_Gujarati, Anek_Latin } from "next/font/google";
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

const about = `Twelve teams, one ground. Fixtures, teams, points table and sponsorship for the ${league.name} in ${league.area}, ${league.city}.`;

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
    <html lang="en-IN" className={`${latin.variable} ${gujarati.variable}`}>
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
