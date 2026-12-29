import "./stats.css";

export default function Stats() {
  return (
    <section className="stats">
      <div className="container flex">
        <div className="stats__card metric-card flex-col">
          <h4 className="stats__card__title metric-label">Total Revenue</h4>
          <p className="stats__card__value metric-value">$24,580</p>
          <div className="flex metric-comparison">
            <div className="stats__up-percentage trend">+12.8%</div>
            <div className="stats__up-percentage__label text-muted">
              vs. last month
            </div>
          </div>
        </div>
        <div className="stats__card metric-card flex-col">
          <h4 className="stats__card__title metric-label">Total orders</h4>
          <p className="stats__card__value metric-value">1,248</p>
          <div className="flex metric-comparison">
            <div className="stats__up-percentage trend">+ 8.2%</div>
            <div className="stats__up-percentage__label text-muted">
              vs. last month
            </div>
          </div>
        </div>
        <div className="stats__card metric-card flex-col">
          <h4 className="stats__card__title metric-label">New customers</h4>
          <p className="stats__card__value metric-value">186</p>
          <div className="flex metric-comparison">
            <div className="stats__up-percentage trend">+5.4%</div>
            <div className="stats__up-percentage__label text-muted">
              vs. last month
            </div>
          </div>
        </div>
        <div className="stats__card metric-card flex-col">
          <h4 className="stats__card__title metric-label">
            Average order value
          </h4>
          <p className="stats__card__value metric-value">$19.69</p>
          <div className="flex metric-comparison">
            <div className="stats__up-percentage trend">-2.1%</div>
            <div className="stats__up-percentage__label text-muted">
              vs. last month
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
