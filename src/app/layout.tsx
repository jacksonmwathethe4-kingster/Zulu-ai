import type { Metadata, Viewport } from "next";
import "./globals.css";
import UniverseProvider from "@/components/universe/universe-provider";
export const metadata: Metadata = {
  title: "ZULU AI",
  description: "One workspace to think, research, create and code.",
  applicationName: "ZULU AI",
  manifest: "/manifest.webmanifest"
};
export const viewport: Viewport = { themeColor: "#07070d", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><UniverseProvider>{children}</UniverseProvider></body></html>;
}
