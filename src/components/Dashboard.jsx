import React from 'react';
import { CalendarDays, ReceiptText, Wallet } from 'lucide-react';
import { categories, money, sum, today } from '../utils/expenses.js';

export default function Dashboard({ rows }) {
  const currentMonth = today().slice(0, 7);
  const totals = categories.map(category => ({ category, amount: sum(rows.filter(row => row.category === category)) }))
    .filter(item => item.amount > 0).sort((a, b) => b.amount - a.amount);
  const monthNames = new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' });
  const months = Array.from({ length: 6 }, (_, index) => {
    const [year, month] = currentMonth.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 6 + index, 1));
    const key = date.toISOString().slice(0, 7);
    return { key, label: monthNames.format(date), amount: sum(rows.filter(row => row.spent_on.startsWith(key))) };
  });
  const max = Math.max(1, ...months.map(month => month.amount));
  return <>
    <div className="stats">
      {[[Wallet, 'Total spent', money(sum(rows))], [CalendarDays, 'This month', money(sum(rows.filter(row => row.spent_on.startsWith(currentMonth))))], [ReceiptText, 'Expenses logged', rows.length]].map(([Icon, label, value]) =>
        <section className="panel stat" key={label}><span className="stat-icon"><Icon size={20}/></span><div><span className="muted">{label}</span><strong>{value}</strong></div></section>)}
    </div>
    <div className="charts">
      <section className="panel chart"><h2>Monthly spending</h2><p className="muted">Last 6 months</p>
        <div className="bars">{months.map(month => <div key={month.key} className="bar-col" title={month.label + ' · ' + money(month.amount)}>
          <span className="bar-value">{month.amount ? month.amount.toLocaleString('en-LK') : '0'}</span>
          <div className="bar-track"><div className="bar" style={{ height: Math.max(2, month.amount / max * 100) + '%' }}/></div>
          <span>{month.label}</span>
        </div>)}</div>
      </section>
      <section className="panel chart"><h2>Spending by category</h2>
        {totals.length ? <div className="breakdown">{totals.map(item => <div key={item.category}>
          <div className="category-line"><span>{item.category}</span><strong>{money(item.amount)}</strong></div>
          <div className="progress"><div style={{ width: item.amount / sum(rows) * 100 + '%' }}/></div>
        </div>)}</div> : <p className="muted">Categories appear after you add an expense.</p>}
      </section>
    </div>
  </>;
}
