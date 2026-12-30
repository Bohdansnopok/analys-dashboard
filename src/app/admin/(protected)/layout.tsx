import Sidebar from "@/components/sidebar/sidebar";
import Header from "@/components/header/header";
import type { ReactNode } from "react";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="site-wrapper flex">
      <Sidebar />
      <main>
        <Header />
        {children}
      </main>
    </div>
  );
}
