"use client";

import { useDashboardPeriod } from "@/components/dashboard-period/dashboard-period";
import { useDashboardData } from "@/components/dashboard-data/dashboard-data";
import { getDashboardMetrics } from "@/lib/dashboard-metrics";
import { useDashboardSettings } from "@/components/dashboard-settings/dashboard-settings";
import "./stats.css";

export default function Stats() {
  const { period } = useDashboardPeriod();
  const { data } = useDashboardData();
  const { settings } = useDashboardSettings();
  const metrics = getDashboardMetrics(data, period, new Date(), settings.currency);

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
              <span className="stats__up-percentage__label text-muted">vs. previous period</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
