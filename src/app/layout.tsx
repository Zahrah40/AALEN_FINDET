import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AalenFindet · Local lost & found",
  description: "A friendly, local place to find lost items and report found belongings in Aalen.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
