import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
});
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "CLEARI — Document intelligence workspace",
  description:
    "CLEARI: upload a PDF or photo and get a plain-language summary, key facts, deadlines and next steps — each tied to quoted evidence from your document. Includes a clearly labelled sample workspace.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0c0b12" },
    { media: "(prefers-color-scheme: light)", color: "#f5f1e8" },
  ],
};

// Runs before paint so the stored theme applies without a flash of the wrong theme.
const themeScript = `(function(){try{var t=localStorage.getItem("cleari-theme");document.documentElement.dataset.theme=t==="light"?"light":"dark";}catch(e){document.documentElement.dataset.theme="dark";}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className={`${fraunces.variable} ${inter.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
