import RevenueChart from "@/components/revenue-chart/revenue-chart";
import "./analytics.css";
import Stats from "@/components/stats/stats";

export default function AnalyticsPage() {
  return (
    <div className="analytics container">
      <Stats />
      <section className="analytics__chart" aria-label="Revenue analytics">
        <RevenueChart showOrderStatuses={false} />
      </section>
    </div>
  );
}
