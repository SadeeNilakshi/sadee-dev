import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import type { Metadata } from "next";
import { Inter, Lato } from "next/font/google";
import "./globals.css";
import "./motion.css";
import "./skills.css";
import "./flow.css";
import "./minime.css";
import Navbar from "./components/Navbar";


const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["300", "400", "500", "600", "700"],
});

const lato = Lato({
  subsets: ["latin"],
  variable: "--font-lato",
  weight: ["300", "400", "700"],
});

export const metadata: Metadata = {
  title: "Sadeesha Nilakshini | UI/UX Engineer",
  description: "UI/UX Engineer & Frontend Developer Portfolio",
  icons: {
    icon: "/logo.png",
    shortcut: "/logo.png",
    apple: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-[#0F0E16] text-white">
        <a href="#services" className="sx-skip">Skip to content</a>
         <Navbar />
        {children}
        <Analytics />
        <SpeedInsights/>
      </body>
    </html>
  );
}

