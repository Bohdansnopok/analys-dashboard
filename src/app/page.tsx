import RevenueChart from "@/components/revenue-chart/revenue-chart";
import Stats from "@/components/stats/stats";
import "./page.css";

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
    </div>
  );
}
