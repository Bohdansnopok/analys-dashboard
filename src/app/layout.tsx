import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/sidebar/sidebar";
import Header from "@/components/header/header";
import { DashboardPeriodProvider } from "@/components/dashboard-period/dashboard-period";
import { DashboardSettingsProvider } from "@/components/dashboard-settings/dashboard-settings";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Analytics dash",
  description: "",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <DashboardPeriodProvider>
          <DashboardSettingsProvider>
            <div className="site-wrapper flex">
              <Sidebar />
              <main>
                <Header />
                {children}
              </main>
            </div>
          </DashboardSettingsProvider>
        </DashboardPeriodProvider>
      </body>
    </html>
  );
}
