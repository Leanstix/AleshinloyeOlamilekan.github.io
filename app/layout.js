import localFont from "next/font/local";
import "./globals.css";

const chango = localFont({ src: "./fonts/chango.woff2", variable: "--chango", display: "swap" });
const overpass = localFont({
  src: "./fonts/overpass.woff2",
  variable: "--overpass",
  weight: "100 900",
  display: "swap",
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

export const viewport = { themeColor: "#0b6b3f" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${chango.variable} ${overpass.variable}`}>
      <body>{children}</body>
    </html>
  );
}
