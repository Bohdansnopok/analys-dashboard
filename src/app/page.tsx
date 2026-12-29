import Stats from "@/components/stats/stats";
import "./page.css";
import RevenueChart from "@/components/revenue-chart/revenue-chart";
import RecentOrders from "@/components/recent-orders/recent-orders";

export default function Home() {
  return (
    <div className="dashboard-content">
      <Stats />
      <section
        className="container dashboard-row"
        aria-label="Revenue analytics"
      >
        <RevenueChart />
      </section>
      <RecentOrders />
    </div>
  );
}
