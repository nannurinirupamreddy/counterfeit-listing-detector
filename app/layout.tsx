import "./globals.css";
import type { ReactNode } from "react";
export const metadata = { title: "Counterfeit Listing Detector", description: "Find counterfeit listings and impersonator accounts, with evidence." };
export default function RootLayout({ children }: { children: ReactNode }) {
  return (<html lang="en"><body>{children}</body></html>);
}
