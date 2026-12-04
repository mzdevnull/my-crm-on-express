import { useEffect, useState } from "react";
import "./Finance.css";

interface Invoice {
  id: number;
  invoiceNumber: string;
  amount: number;
  paidAmount: number;
  issueDate: string;
  dueDate: string;
  status: string;
  client?: { name: string } | null;
  project?: { title: string } | null;
}

interface Expense {
  id: number;
  title: string;
  amount: number;
  category: string;
  date: string;
  status: string;
}

const API_URL = "http://localhost:3000";
const money = (amount: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);

const months = [
  { label: "Jul", revenue: 48, expenses: 26 },
  { label: "Aug", revenue: 67, expenses: 34 },
  { label: "Sep", revenue: 56, expenses: 30 },
  { label: "Oct", revenue: 76, expenses: 42 },
  { label: "Nov", revenue: 62, expenses: 36 },
  { label: "Dec", revenue: 91, expenses: 48 },
];

function Finance() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceAmount, setInvoiceAmount] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [invoiceDueDate, setInvoiceDueDate] = useState("");
  const [invoiceStatus, setInvoiceStatus] = useState("Pending");
  const [expenseTitle, setExpenseTitle] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseCategory, setExpenseCategory] = useState("Other");
  const [expenseDate, setExpenseDate] = useState("");
  const [financeError, setFinanceError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };
    fetch(`${API_URL}/invoices`, { headers }).then((response) => response.ok ? response.json() : []).then((data: Invoice[]) => setInvoices(data)).catch((error) => console.error("Failed to load invoices:", error));
    fetch(`${API_URL}/expenses`, { headers }).then((response) => response.ok ? response.json() : []).then((data: Expense[]) => setExpenses(data)).catch((error) => console.error("Failed to load expenses:", error));
  }, []);

  async function addInvoice(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const response = await fetch(`${API_URL}/invoices`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
        body: JSON.stringify({ invoiceNumber, amount: Number(invoiceAmount), issueDate: invoiceDate, dueDate: invoiceDueDate, status: invoiceStatus }),
      });
      const data = await response.json();
      if (!response.ok) { setFinanceError(data.error || "Could not add invoice"); return; }
      setInvoices((current) => [data, ...current]);
      setInvoiceNumber(""); setInvoiceAmount(""); setInvoiceDate(""); setInvoiceDueDate(""); setInvoiceStatus("Pending"); setFinanceError(""); setShowInvoiceForm(false);
    } catch { setFinanceError("Could not connect to the server"); }
  }

  async function deleteInvoice(id: number) {
    try {
      const response = await fetch(`${API_URL}/invoices/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
      if (!response.ok) { setFinanceError("Could not delete invoice"); return; }
      setInvoices((current) => current.filter((invoice) => invoice.id !== id)); setFinanceError("");
    } catch { setFinanceError("Could not connect to the server"); }
  }

  async function addExpense(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const response = await fetch(`${API_URL}/expenses`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
        body: JSON.stringify({ title: expenseTitle, amount: Number(expenseAmount), category: expenseCategory, date: expenseDate, status: "Paid" }),
      });
      const data = await response.json();
      if (!response.ok) { setFinanceError(data.error || "Could not add expense"); return; }
      setExpenses((current) => [data, ...current]);
      setExpenseTitle(""); setExpenseAmount(""); setExpenseCategory("Other"); setExpenseDate(""); setFinanceError(""); setShowExpenseForm(false);
    } catch { setFinanceError("Could not connect to the server"); }
  }

  async function deleteExpense(id: number) {
    try {
      const response = await fetch(`${API_URL}/expenses/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
      if (!response.ok) { setFinanceError("Could not delete expense"); return; }
      setExpenses((current) => current.filter((expense) => expense.id !== id)); setFinanceError("");
    } catch { setFinanceError("Could not connect to the server"); }
  }

  const totalRevenue = invoices.reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);
  const totalPaid = invoices.reduce((sum, invoice) => sum + Number(invoice.paidAmount || 0), 0);
  const totalOutstanding = invoices.reduce((sum, invoice) => sum + Math.max(0, Number(invoice.amount || 0) - Number(invoice.paidAmount || 0)), 0);
  const totalExpenses = expenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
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
          <article className="finance-metric"><div><span>Revenue</span><b className="finance-metric-icon violet">↗</b></div><strong>{money(totalRevenue)}</strong><small>From {invoices.length} invoices</small></article>
          <article className="finance-metric"><div><span>Payments</span><b className="finance-metric-icon green">✓</b></div><strong>{money(totalPaid)}</strong><small>Payments received</small></article>
          <article className="finance-metric"><div><span>Expenses</span><b className="finance-metric-icon blue">↘</b></div><strong>{money(totalExpenses)}</strong><small>Across {expenses.length} records</small></article>
          <article className="finance-metric"><div><span>Outstanding</span><b className="finance-metric-icon amber">◷</b></div><strong>{money(totalOutstanding)}</strong><small>Open invoice balance</small></article>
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
        <header className="finance-card-header table-heading"><div><h2>Invoices</h2><p>Recent invoices and payment status</p></div><div className="finance-table-actions"><span className="table-count">{invoices.length} invoices</span><button className="finance-add-button" type="button" onClick={() => { setShowInvoiceForm(!showInvoiceForm); setFinanceError(""); }}>＋ Add invoice</button></div></header>
        {showInvoiceForm && <form className="finance-inline-form" onSubmit={addInvoice}><label>Invoice number<input value={invoiceNumber} onChange={(event) => setInvoiceNumber(event.target.value)} required /></label><label>Amount<input type="number" min="0.01" step="0.01" value={invoiceAmount} onChange={(event) => setInvoiceAmount(event.target.value)} required /></label><label>Issued<input type="date" value={invoiceDate} onChange={(event) => setInvoiceDate(event.target.value)} /></label><label>Due date<input type="date" value={invoiceDueDate} onChange={(event) => setInvoiceDueDate(event.target.value)} /></label><label>Status<select value={invoiceStatus} onChange={(event) => setInvoiceStatus(event.target.value)}><option>Draft</option><option>Pending</option><option>Partially Paid</option><option>Paid</option><option>Overdue</option></select></label><button className="finance-add-button" type="submit">Save invoice</button></form>}
        {financeError && <p className="finance-error" role="status">{financeError}</p>}
        <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Invoice</th><th>Client</th><th>Project</th><th>Issued</th><th>Due date</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead><tbody>
          {invoices.map((invoice) => <tr key={invoice.id}><td className="invoice-number">{invoice.invoiceNumber}</td><td><ClientName name={invoice.client?.name || "—"} /></td><td>{invoice.project?.title || "—"}</td><td>{invoice.issueDate || "—"}</td><td>{invoice.dueDate || "—"}</td><td className="money-cell">{money(Number(invoice.amount))}</td><td><Status kind={invoice.status === "Partially Paid" ? "partial" : invoice.status.toLowerCase()}>{invoice.status}</Status></td><td><button className="finance-delete-button" type="button" onClick={() => deleteInvoice(invoice.id)}>Delete</button></td></tr>)}
          {invoices.length === 0 && <tr><td className="finance-empty-cell" colSpan={8}>No invoices yet.</td></tr>}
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
          <header className="finance-card-header table-heading"><div><h2>Expenses</h2><p>Recent company expenses</p></div><div className="finance-table-actions"><span className="table-count">{expenses.length} expenses</span><button className="finance-add-button" type="button" onClick={() => { setShowExpenseForm(!showExpenseForm); setFinanceError(""); }}>＋ Add expense</button></div></header>
          {showExpenseForm && <form className="finance-inline-form" onSubmit={addExpense}><label>Expense<input value={expenseTitle} onChange={(event) => setExpenseTitle(event.target.value)} required /></label><label>Amount<input type="number" min="0.01" step="0.01" value={expenseAmount} onChange={(event) => setExpenseAmount(event.target.value)} required /></label><label>Category<select value={expenseCategory} onChange={(event) => setExpenseCategory(event.target.value)}><option>Hosting</option><option>Software</option><option>Marketing</option><option>Salaries</option><option>Equipment</option><option>Other</option></select></label><label>Date<input type="date" value={expenseDate} onChange={(event) => setExpenseDate(event.target.value)} /></label><button className="finance-add-button" type="submit">Save expense</button></form>}
          {financeError && <p className="finance-error" role="status">{financeError}</p>}
          <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Expense</th><th>Category</th><th>Date</th><th>Amount</th><th>Action</th></tr></thead><tbody>
            {expenses.map((expense) => <tr key={expense.id}><td>{expense.title}</td><td><Category>{expense.category}</Category></td><td>{expense.date || "—"}</td><td className="money-cell">{money(Number(expense.amount))}</td><td><button className="finance-delete-button" type="button" onClick={() => deleteExpense(expense.id)}>Delete</button></td></tr>)}
            {expenses.length === 0 && <tr><td className="finance-empty-cell" colSpan={5}>No expenses yet.</td></tr>}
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
