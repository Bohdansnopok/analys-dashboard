"use client";

import {
  useDashboardPeriod,
  type DashboardPeriod,
} from "@/components/dashboard-period/dashboard-period";
import "./stats.css";

type Metric = {
  title: string;
  value: string;
  change: string;
  negative?: boolean;
};

const metricsByPeriod: Record<DashboardPeriod, Metric[]> = {
  "Last 7 days": [
    { title: "Total Revenue", value: "$5,840", change: "+6.7%" },
    { title: "Total orders", value: "286", change: "+7.1%" },
    { title: "New customers", value: "42", change: "+4.2%" },
    {
      title: "Average order value",
      value: "$20.42",
      change: "+0.8%",
    },
  ],
  "Last 30 days": [
    { title: "Total Revenue", value: "$24,580", change: "+12.8%" },
    { title: "Total orders", value: "1,248", change: "+8.2%" },
    { title: "New customers", value: "186", change: "+5.4%" },
    {
      title: "Average order value",
      value: "$19.69",
      change: "-2.1%",
      negative: true,
    },
  ],
  "Last 90 days": [
    { title: "Total Revenue", value: "$71,240", change: "+10.2%" },
    { title: "Total orders", value: "3,864", change: "+8.2%" },
    { title: "New customers", value: "612", change: "+5.4%" },
    {
      title: "Average order value",
      value: "$18.44",
      change: "-1.2%",
      negative: true,
    },
  ],
  "This year": [
    { title: "Total Revenue", value: "$186,420", change: "+14.6%" },
    { title: "Total orders", value: "10,284", change: "+9.8%" },
    { title: "New customers", value: "1,486", change: "+7.3%" },
    {
      title: "Average order value",
      value: "$18.12",
      change: "-0.6%",
      negative: true,
    },
  ],
};

export default function Stats() {
  const { period } = useDashboardPeriod();

  return (
    <section className="stats">
      <div className="container flex">
        {metricsByPeriod[period].map((metric) => (
          <article
            className="stats__card metric-card flex-col"
            key={metric.title}
          >
            <h4 className="stats__card__title metric-label">{metric.title}</h4>
            <p className="stats__card__value metric-value">{metric.value}</p>
            <div className="flex metric-comparison">
              <span
                className={`stats__up-percentage trend${metric.negative ? " is-negative" : ""}`}
              >
                {metric.change}
              </span>
              <span className="stats__up-percentage__label text-muted">
                vs. previous period
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
