import type { Metadata } from "next";
import {
  Cinzel,
  Cormorant_Garamond,
  Lora,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["italic", "normal"],
  variable: "--font-script",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-serif",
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
      className={`${cinzel.variable} ${cormorant.variable} ${plusJakarta.variable} ${lora.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
