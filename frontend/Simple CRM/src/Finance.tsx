import "./Finance.css";

const months = [
  { label: "Jul", revenue: 48, expenses: 26 },
  { label: "Aug", revenue: 67, expenses: 34 },
  { label: "Sep", revenue: 56, expenses: 30 },
  { label: "Oct", revenue: 76, expenses: 42 },
  { label: "Nov", revenue: 62, expenses: 36 },
  { label: "Dec", revenue: 91, expenses: 48 },
];

function Finance() {
  return (
    <main className="finance-page">
      <header className="finance-heading">
        <div>
          <span className="finance-eyebrow">NORTHSTAR · WORKSPACE</span>
          <h1>Finance</h1>
          <p>A clear view of your business finances.</p>
        </div>
        <div className="finance-period"><span className="period-dot" /> December 2026 <span aria-hidden="true">⌄</span></div>
      </header>

      <nav className="finance-nav" aria-label="Finance sections">
        <a className="active" href="#finance-overview">Overview</a>
        <a href="#finance-invoices">Invoices</a>
        <a href="#finance-payments">Payments</a>
        <a href="#finance-expenses">Expenses</a>
      </nav>

      <section id="finance-overview" className="finance-overview">
        <div className="finance-metrics">
          <article className="finance-metric"><div><span>Revenue</span><b className="finance-metric-icon violet">↗</b></div><strong>$35,500</strong><small><i>↑ 12.8%</i> vs last month</small></article>
          <article className="finance-metric"><div><span>Payments</span><b className="finance-metric-icon green">✓</b></div><strong>$13,400</strong><small><i>↑ 8.2%</i> received this month</small></article>
          <article className="finance-metric"><div><span>Expenses</span><b className="finance-metric-icon blue">↘</b></div><strong>$11,059</strong><small>Across 4 categories</small></article>
          <article className="finance-metric"><div><span>Outstanding</span><b className="finance-metric-icon amber">◷</b></div><strong>$21,500</strong><small>2 invoices need attention</small></article>
        </div>

        <article className="finance-card finance-chart-card">
          <header className="finance-card-header">
            <div><h2>Income &amp; expenses</h2><p>Monthly financial activity</p></div>
            <div className="chart-legend"><span><i className="legend-revenue" />Revenue</span><span><i className="legend-expenses" />Expenses</span></div>
          </header>
          <div className="finance-chart">
            <div className="chart-scale"><span>$12k</span><span>$8k</span><span>$4k</span><span>$0</span></div>
            <div className="chart-plot">
              <div className="chart-guides"><i /><i /><i /><i /></div>
              {months.map((month) => (
                <div className="chart-month" key={month.label}>
                  <div className="chart-bars"><span className="revenue-bar" style={{ height: `${month.revenue}%` }} /><span className="expenses-bar" style={{ height: `${month.expenses}%` }} /></div>
                  <small>{month.label}</small>
                </div>
              ))}
            </div>
          </div>
        </article>
      </section>

      <section id="finance-invoices" className="finance-card finance-table-card">
        <header className="finance-card-header table-heading"><div><h2>Invoices</h2><p>Recent invoices and payment status</p></div><span className="table-count">5 invoices</span></header>
        <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Invoice</th><th>Client</th><th>Project</th><th>Issued</th><th>Due date</th><th>Amount</th><th>Status</th></tr></thead><tbody>
          <tr><td className="invoice-number">INV-2026-044</td><td><ClientName name="Solis Health" /></td><td>Research phase</td><td>Dec 01, 2026</td><td>Dec 18, 2026</td><td className="money-cell">$4,600</td><td><Status kind="draft">Draft</Status></td></tr>
          <tr><td className="invoice-number">INV-2026-043</td><td><ClientName name="Lumen Labs" /></td><td>Product website</td><td>Nov 25, 2026</td><td>Dec 08, 2026</td><td className="money-cell">$6,800</td><td><Status kind="pending">Pending</Status></td></tr>
          <tr><td className="invoice-number">INV-2026-042</td><td><ClientName name="Northwind Co." /></td><td>CRM implementation</td><td>Nov 18, 2026</td><td>Dec 10, 2026</td><td className="money-cell">$12,500</td><td><Status kind="partial">Partially paid</Status></td></tr>
          <tr><td className="invoice-number">INV-2026-041</td><td><ClientName name="Acme Studio" /></td><td>Brand refresh</td><td>Nov 02, 2026</td><td>Nov 16, 2026</td><td className="money-cell">$8,400</td><td><Status kind="paid">Paid</Status></td></tr>
          <tr><td className="invoice-number">INV-2026-039</td><td><ClientName name="Acme Studio" /></td><td>Discovery sprint</td><td>Oct 01, 2026</td><td>Oct 15, 2026</td><td className="money-cell">$3,200</td><td><Status kind="overdue">Overdue</Status></td></tr>
        </tbody></table></div>
      </section>

      <section className="finance-lower-grid">
        <article id="finance-payments" className="finance-card finance-table-card">
          <header className="finance-card-header table-heading"><div><h2>Payments</h2><p>Latest incoming payments</p></div><span className="table-count">2 payments</span></header>
          <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Client</th><th>Invoice</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead><tbody>
            <tr><td><ClientName name="Northwind Co." /></td><td className="invoice-number">INV-2026-042</td><td>Nov 28, 2026</td><td className="money-cell">$5,000</td><td><Status kind="paid">Received</Status></td></tr>
            <tr><td><ClientName name="Acme Studio" /></td><td className="invoice-number">INV-2026-041</td><td>Nov 14, 2026</td><td className="money-cell">$8,400</td><td><Status kind="paid">Received</Status></td></tr>
          </tbody></table></div>
        </article>

        <article id="finance-expenses" className="finance-card finance-table-card">
          <header className="finance-card-header table-heading"><div><h2>Expenses</h2><p>Recent company expenses</p></div><span className="table-count">4 expenses</span></header>
          <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Expense</th><th>Category</th><th>Date</th><th>Amount</th></tr></thead><tbody>
            <tr><td>Cloud infrastructure</td><td><Category>Hosting</Category></td><td>Dec 01, 2026</td><td className="money-cell">$420</td></tr>
            <tr><td>Design suite licenses</td><td><Category>Software</Category></td><td>Nov 27, 2026</td><td className="money-cell">$189</td></tr>
            <tr><td>Campaign production</td><td><Category>Marketing</Category></td><td>Nov 22, 2026</td><td className="money-cell">$1,250</td></tr>
            <tr><td>Team payroll</td><td><Category>Salaries</Category></td><td>Nov 20, 2026</td><td className="money-cell">$9,200</td></tr>
          </tbody></table></div>
        </article>
      </section>
    </main>
  );
}

function ClientName({ name }: { name: string }) {
  return <span className="finance-client"><b>{name.charAt(0)}</b>{name}</span>;
}

function Status({ kind, children }: { kind: string; children: string }) {
  return <span className={`finance-status ${kind}`}><i />{children}</span>;
}

function Category({ children }: { children: string }) {
  return <span className="finance-category">{children}</span>;
}

export default Finance;
