import type { Metadata } from "next";
import { Hanken_Grotesk, JetBrains_Mono, Spectral } from "next/font/google";
import "./globals.css";

const spectral = Spectral({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const hankenGrotesk = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

const eventName = process.env.NEXT_PUBLIC_EVENT_NAME?.trim() || "Tanglaw II";
const eventTagline =
  process.env.NEXT_PUBLIC_EVENT_TAGLINE?.trim() ||
  "Grounded in Grace, Aligned in Time";

export const metadata: Metadata = {
  title: `${eventName} — Write a Letter to the Future | JPIA DLSL`,
  description: `${eventName}: ${eventTagline}. Write a letter to your future self or someone special and schedule it to arrive right on time. Presented by JPIA — De La Salle Lipa Local Chapter.`,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${spectral.variable} ${hankenGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
