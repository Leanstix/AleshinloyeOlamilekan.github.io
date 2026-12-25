import localFont from "next/font/local";
import "./globals.css";

const danfo = localFont({ src: "./fonts/danfo.woff2", variable: "--danfo", display: "swap" });
const familjen = localFont({
  src: "./fonts/familjen-grotesk.woff2",
  variable: "--familjen",
  weight: "400 700",
  display: "swap",
});
// Only for the Yoruba letters the main file leaves out.
const familjenExt = localFont({
  src: "./fonts/familjen-grotesk-ext.woff2",
  variable: "--familjen-ext",
  weight: "400 700",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA, U+0300-036F, U+1E00-1EFF, U+20A6" }],
});

const basePath =
  process.env.GITHUB_ACTIONS === "true"
    ? "/AleshinloyeOlamilekan.github.io"
    : "";

export const metadata = {
  title: "Aleshinloye Olamilekan — Full Stack Engineer",
  description:
    "Full stack engineer in Ibadan, Nigeria. Selected work in marketplace payments, multi-tenant platforms, open-source developer tools, and applied AI.",
  icons: { icon: `${basePath}/icon.svg` },
  openGraph: {
    title: "Aleshinloye Olamilekan — Full Stack Engineer",
    description:
      "Thoughtful interfaces. Dependable systems. Explore my work in product engineering, backend systems, and applied AI.",
    type: "website",
    locale: "en_NG",
  },
};

export const viewport = { themeColor: "#eef2f8" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${danfo.variable} ${familjen.variable} ${familjenExt.variable}`}>
      <body>{children}</body>
    </html>
  );
}
