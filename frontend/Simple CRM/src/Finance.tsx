import { API_URL } from './api';
import { useEffect, useState } from "react";
import "./Finance.css";

const labels: Record<string, string> = {
  "Paid": "Оплачен",
  "Draft": "Черновик",
  "Overdue": "Просрочен",
  "Partially Paid": "Частично оплачен",
  "Pending": "Ожидает оплаты",
  "Other": "Прочее",
  "Software": "Программы",
  "Hosting": "Хостинг",
  "Marketing": "Маркетинг",
  "Salaries": "Зарплаты",
  "Equipment": "Оборудование",
};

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

const money = (amount: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);

const months = [
  { label: "Июл", revenue: 48, expenses: 26 },
  { label: "Авг", revenue: 67, expenses: 34 },
  { label: "Сен", revenue: 56, expenses: 30 },
  { label: "Окт", revenue: 76, expenses: 42 },
  { label: "Ноя", revenue: 62, expenses: 36 },
  { label: "Дек", revenue: 91, expenses: 48 },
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
      if (!response.ok) { setFinanceError(data.error || "Не удалось добавить счёт"); return; }
      setInvoices((current) => [data, ...current]);
      setInvoiceNumber(""); setInvoiceAmount(""); setInvoiceDate(""); setInvoiceDueDate(""); setInvoiceStatus("Pending"); setFinanceError(""); setShowInvoiceForm(false);
    } catch { setFinanceError("Нет соединения с сервером"); }
  }

  async function deleteInvoice(id: number) {
    try {
      const response = await fetch(`${API_URL}/invoices/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
      if (!response.ok) { setFinanceError("Не удалось удалить счёт"); return; }
      setInvoices((current) => current.filter((invoice) => invoice.id !== id)); setFinanceError("");
    } catch { setFinanceError("Нет соединения с сервером"); }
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
      if (!response.ok) { setFinanceError(data.error || "Не удалось добавить расход"); return; }
      setExpenses((current) => [data, ...current]);
      setExpenseTitle(""); setExpenseAmount(""); setExpenseCategory("Other"); setExpenseDate(""); setFinanceError(""); setShowExpenseForm(false);
    } catch { setFinanceError("Нет соединения с сервером"); }
  }

  async function deleteExpense(id: number) {
    try {
      const response = await fetch(`${API_URL}/expenses/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
      if (!response.ok) { setFinanceError("Не удалось удалить расход"); return; }
      setExpenses((current) => current.filter((expense) => expense.id !== id)); setFinanceError("");
    } catch { setFinanceError("Нет соединения с сервером"); }
  }

  const totalRevenue = invoices.reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);
  const totalPaid = invoices.reduce((sum, invoice) => sum + Number(invoice.paidAmount || 0), 0);
  const totalOutstanding = invoices.reduce((sum, invoice) => sum + Math.max(0, Number(invoice.amount || 0) - Number(invoice.paidAmount || 0)), 0);
  const totalExpenses = expenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
  return (
    <main className="finance-page">
      <header className="finance-heading">
        <div>
          <h1>Финансы</h1>
        </div>
        <div className="finance-period"><span className="period-dot" /> Декабрь 2026 <span aria-hidden="true">⌄</span></div>
      </header>

      <nav className="finance-nav" aria-label="Разделы финансов">
        <a className="active" href="#finance-overview">Обзор</a>
        <a href="#finance-invoices">Счета</a>
        <a href="#finance-payments">Платежи</a>
        <a href="#finance-expenses">Расходы</a>
      </nav>

      <section id="finance-overview" className="finance-overview">
        <div className="finance-metrics">
          <article className="finance-metric"><div><span>Доходы</span><b className="finance-metric-icon violet">↗</b></div><strong>{money(totalRevenue)}</strong><small>Счетов: {invoices.length}</small></article>
          <article className="finance-metric"><div><span>Платежи</span><b className="finance-metric-icon green">✓</b></div><strong>{money(totalPaid)}</strong><small>Полученные платежи</small></article>
          <article className="finance-metric"><div><span>Расходы</span><b className="finance-metric-icon blue">↘</b></div><strong>{money(totalExpenses)}</strong><small>Записей: {expenses.length}</small></article>
          <article className="finance-metric"><div><span>К оплате</span><b className="finance-metric-icon amber">◷</b></div><strong>{money(totalOutstanding)}</strong><small>Остаток по счетам</small></article>
        </div>

        <article className="finance-card finance-chart-card">
          <header className="finance-card-header">
            <div><h2>Доходы и расходы</h2><p>По месяцам</p></div>
            <div className="chart-legend"><span><i className="legend-revenue" />Доходы</span><span><i className="legend-expenses" />Расходы</span></div>
          </header>
          <div className="finance-chart">
            <div className="chart-scale"><span>$12k</span><span>$8k</span><span>$4k</span><span>$0</span></div>
            <div className="chart-plot">
              <div className="chart-guides"><i /><i /><i /><i /></div>
              {(["revenue", "expenses"] as const).map(series => (
                <svg key={series} className={`finance-trend ${series}`}
                  viewBox={`0 0 ${months.length * 100} 100`} preserveAspectRatio="none" aria-hidden="true">
                  <polyline vectorEffect="non-scaling-stroke"
                    points={months.map((month, i) => `${50 + i * 100},${100 - month[series]}`).join(" ")} />
                </svg>
              ))}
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
        <header className="finance-card-header table-heading"><div><h2>Счета</h2><p>Последние счета и статус оплаты</p></div><div className="finance-table-actions"><span className="table-count">Счетов: {invoices.length}</span><button className="finance-add-button" type="button" onClick={() => { setShowInvoiceForm(!showInvoiceForm); setFinanceError(""); }}>＋ Добавить счёт</button></div></header>
        {showInvoiceForm && <form className="finance-inline-form" onSubmit={addInvoice}><label>Номер счёта<input value={invoiceNumber} onChange={(event) => setInvoiceNumber(event.target.value)} required /></label><label>Сумма<input type="number" min="0.01" step="0.01" value={invoiceAmount} onChange={(event) => setInvoiceAmount(event.target.value)} required /></label><label>Дата выставления<input type="date" value={invoiceDate} onChange={(event) => setInvoiceDate(event.target.value)} /></label><label>Срок<input type="date" value={invoiceDueDate} onChange={(event) => setInvoiceDueDate(event.target.value)} /></label><label>Статус<select value={invoiceStatus} onChange={(event) => setInvoiceStatus(event.target.value)}><option value="Draft">Черновик</option><option value="Pending">Ожидает оплаты</option><option value="Partially Paid">Частично оплачен</option><option value="Paid">Оплачен</option><option value="Overdue">Просрочен</option></select></label><button className="finance-add-button" type="submit">Сохранить счёт</button></form>}
        {financeError && <p className="finance-error" role="status">{financeError}</p>}
        <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Счёт</th><th>Клиент</th><th>Проект</th><th>Дата выставления</th><th>Срок</th><th>Сумма</th><th>Статус</th><th>Действия</th></tr></thead><tbody>
          {invoices.map((invoice) => <tr key={invoice.id}><td className="invoice-number">{invoice.invoiceNumber}</td><td><ClientName name={invoice.client?.name || "—"} /></td><td>{invoice.project?.title || "—"}</td><td>{invoice.issueDate || "—"}</td><td>{invoice.dueDate || "—"}</td><td className="money-cell">{money(Number(invoice.amount))}</td><td><Status kind={invoice.status === "Partially Paid" ? "partial" : invoice.status.toLowerCase()}>{labels[invoice.status] ?? invoice.status}</Status></td><td><button className="finance-delete-button" type="button" onClick={() => deleteInvoice(invoice.id)}>Удалить</button></td></tr>)}
          {invoices.length === 0 && <tr><td className="finance-empty-cell" colSpan={8}>Счетов пока нет.</td></tr>}
        </tbody></table></div>
      </section>

      <section className="finance-lower-grid">
        <article id="finance-payments" className="finance-card finance-table-card">
          <header className="finance-card-header table-heading"><div><h2>Платежи</h2><p>Последние поступления</p></div><span className="table-count">Платежей: 2</span></header>
          <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Клиент</th><th>Счёт</th><th>Дата</th><th>Сумма</th><th>Статус</th></tr></thead><tbody>
            <tr><td><ClientName name="Northwind Co." /></td><td className="invoice-number">INV-2026-042</td><td>28 ноя 2026</td><td className="money-cell">$5,000</td><td><Status kind="paid">Получен</Status></td></tr>
            <tr><td><ClientName name="Acme Studio" /></td><td className="invoice-number">INV-2026-041</td><td>14 ноя 2026</td><td className="money-cell">$8,400</td><td><Status kind="paid">Получен</Status></td></tr>
          </tbody></table></div>
        </article>

        <article id="finance-expenses" className="finance-card finance-table-card">
          <header className="finance-card-header table-heading"><div><h2>Расходы</h2><p>Последние расходы компании</p></div><div className="finance-table-actions"><span className="table-count">Расходов: {expenses.length}</span><button className="finance-add-button" type="button" onClick={() => { setShowExpenseForm(!showExpenseForm); setFinanceError(""); }}>＋ Добавить расход</button></div></header>
          {showExpenseForm && <form className="finance-inline-form" onSubmit={addExpense}><label>Расход<input value={expenseTitle} onChange={(event) => setExpenseTitle(event.target.value)} required /></label><label>Сумма<input type="number" min="0.01" step="0.01" value={expenseAmount} onChange={(event) => setExpenseAmount(event.target.value)} required /></label><label>Категория<select value={expenseCategory} onChange={(event) => setExpenseCategory(event.target.value)}><option value="Hosting">Хостинг</option><option value="Software">Программы</option><option value="Marketing">Маркетинг</option><option value="Salaries">Зарплаты</option><option value="Equipment">Оборудование</option><option value="Other">Прочее</option></select></label><label>Дата<input type="date" value={expenseDate} onChange={(event) => setExpenseDate(event.target.value)} /></label><button className="finance-add-button" type="submit">Сохранить расход</button></form>}
          {financeError && <p className="finance-error" role="status">{financeError}</p>}
          <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Расход</th><th>Категория</th><th>Дата</th><th>Сумма</th><th>Действия</th></tr></thead><tbody>
            {expenses.map((expense) => <tr key={expense.id}><td>{expense.title}</td><td><Category>{labels[expense.category] ?? expense.category}</Category></td><td>{expense.date || "—"}</td><td className="money-cell">{money(Number(expense.amount))}</td><td><button className="finance-delete-button" type="button" onClick={() => deleteExpense(expense.id)}>Удалить</button></td></tr>)}
            {expenses.length === 0 && <tr><td className="finance-empty-cell" colSpan={5}>Расходов пока нет.</td></tr>}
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
