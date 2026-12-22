import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "ZULU AI",
  description: "One workspace to think, research, create and code.",
  applicationName: "ZULU AI",
  manifest: "/manifest.webmanifest"
};
export const viewport: Viewport = { themeColor: "#09090f", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
