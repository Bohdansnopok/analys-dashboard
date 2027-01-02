import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { DashboardPeriodProvider } from "@/components/dashboard-period/dashboard-period";
import WorkspaceProviders from "@/components/workspace-providers/workspace-providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MetricFlow — Business Analytics",
  description: "Track business performance, orders, income, expenses and customers in one workspace.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <DashboardPeriodProvider>
          <Suspense fallback={null}>
            <WorkspaceProviders>{children}</WorkspaceProviders>
          </Suspense>
        </DashboardPeriodProvider>
      </body>
    </html>
  );
}
