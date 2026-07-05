import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";

export const metadata: Metadata = {
  title: "Video Dashboard",
  description: "Internal production dashboard for the n8n video automation system",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Sidebar />
        <main className="ml-[72px] min-h-screen">{children}</main>
      </body>
    </html>
  );
}
