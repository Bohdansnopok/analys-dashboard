"use client";

import {
  useDashboardPeriod,
  type DashboardPeriod,
} from "@/components/dashboard-period/dashboard-period";
import { useDashboardData } from "@/components/dashboard-data/dashboard-data";
import "./stats.css";

type Metric = {
  title: string;
  value: string;
  change: string;
  negative?: boolean;
};

export default function Stats() {
  const { period } = useDashboardPeriod();
  const { data } = useDashboardData();
  const values = data.periodMetrics[period as DashboardPeriod];
  const currency = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  });
  const metrics: Metric[] = [
    { title: "Total Revenue", value: currency.format(values.revenue), change: values.change },
    { title: "Total orders", value: values.orders.toLocaleString("en-US"), change: values.ordersChange },
    { title: "New customers", value: values.customers.toLocaleString("en-US"), change: values.customersChange },
    { title: "Average order value", value: currency.format(values.average), change: values.averageChange, negative: values.averageChange.startsWith("−") || values.averageChange.startsWith("-") },
  ];

  return (
    <section className="stats">
      <div className="container flex">
        {metrics.map((metric) => (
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
