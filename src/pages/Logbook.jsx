import React, { useEffect, useState } from 'react';
import { ArrowUpRight, ClipboardList, LayoutDashboard, List, LogOut, Pencil, Plus, Search, Wrench } from 'lucide-react';
import Brand from '../components/Brand.jsx';
import Dashboard from '../components/Dashboard.jsx';
import ExpenseEditor from '../components/ExpenseEditor.jsx';
import RepairTasks from '../components/RepairTasks.jsx';
import { supabase } from '../lib/supabase.js';
import { findReceiptExpenses, loadExpenses } from '../lib/expenses.js';
import { categories, dateLabel, money } from '../utils/expenses.js';

export default function Logbook({ user }) {
  const [view, setView] = useState('Dashboard');
  const [rows, setRows] = useState([]);
  const [editor, setEditor] = useState(null);
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState('');
  const [month, setMonth] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const request = React.useRef(0);
  async function refresh() {
    const ticket = ++request.current;
    setError('');
    try {
      const result = await loadExpenses();
      if (ticket === request.current) setRows(result);
    } catch (failure) {
      if (ticket === request.current) setError(failure.message);
    } finally {
      if (ticket === request.current) setLoading(false);
    }
  }
  useEffect(() => { refresh(); return () => { request.current++; }; }, []);
  const query = keyword.trim().toLocaleLowerCase();
  const [receiptMatches, setReceiptMatches] = useState({ query: '', ids: new Set() });
  const [receiptSearchError, setReceiptSearchError] = useState('');
  useEffect(() => {
    if (view !== 'Expenses' || !query) return;
    let active = true;
    const timer = setTimeout(async () => {
      setReceiptSearchError('');
      try {
        const ids = await findReceiptExpenses(query);
        if (active) setReceiptMatches({ query, ids: new Set(ids) });
      } catch (failure) {
        if (active) {
          setReceiptMatches({ query, ids: new Set() });
          setReceiptSearchError(failure.message);
        }
      }
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [query, view, editor]);
  const searchingReceipts = view === 'Expenses' && query && receiptMatches.query !== query;
  const visible = view === 'Dashboard' ? rows.slice(0, 5) : rows.filter(row =>
    (!category || row.category === category) && (!month || row.spent_on.startsWith(month)) &&
    ([row.reason, row.notes, row.category, row.spent_on, row.amount].some(value => String(value).toLocaleLowerCase().includes(query)) || (receiptMatches.query === query && receiptMatches.ids.has(row.id))));
  return <div className="shell">
    <aside><Brand/><nav aria-label="Main">
      {[[LayoutDashboard, 'Dashboard'], [List, 'Expenses'], [ClipboardList, 'Repair to-dos']].map(([Icon, label]) => <button key={label} aria-current={view === label ? 'page' : undefined} onClick={() => setView(label)}><Icon size={19}/>{label}</button>)}
    </nav>{user && <button className="signout" onClick={async () => { const result = await supabase.auth.signOut(); if (result.error) setError(result.error.message); }}><LogOut size={18}/> Sign out</button>}</aside>
    <main className="workspace">
      {!supabase && <div className="demo">Demo mode · Sample entries and edits reset on refresh.</div>}
      {view === 'Repair to-dos' ? <RepairTasks/> : <>
      <header><div><h1>{view}</h1><p className="muted">{view === 'Dashboard' ? 'An overview of your jeep repair costs.' : 'Search, filter, and manage repair expenses.'}</p></div><button className="primary" onClick={() => setEditor({})}><Plus size={19}/> Add expense</button></header>
      {error && <div className="error" role="alert">{error} {error && <button onClick={refresh}>Retry</button>}</div>}
      {loading ? <p role="status" className="muted">Loading expenses…</p> : <>
        {view === 'Dashboard' && <Dashboard rows={rows}/>}
        <section className="panel ledger">
          {view === 'Dashboard' ? <div className="ledger-head"><h2>Recent expenses</h2><button className="text-button" onClick={() => setView('Expenses')}>View all <ArrowUpRight size={16}/></button></div> :
            <div className="filters">
              <label className="search"><Search size={18}/><input aria-label="Search expenses" placeholder="Search expenses or receipt names" value={keyword} onChange={event => setKeyword(event.target.value)}/></label>
              <select aria-label="Filter by category" value={category} onChange={event => setCategory(event.target.value)}><option value="">All categories</option>{categories.map(item => <option key={item}>{item}</option>)}</select>
              <input type="month" aria-label="Filter by month" value={month} onChange={event => setMonth(event.target.value)}/>
              {(keyword || category || month) && <button className="text-button" onClick={() => { setKeyword(''); setCategory(''); setMonth(''); }}>Clear filters</button>}
            </div>}
          {view === 'Expenses' && query && receiptSearchError && <p role="alert" className="error">Receipt search failed. {receiptSearchError}</p>}{visible.length ? <div className="table-wrap"><table><thead><tr><th scope="col">Reason</th><th scope="col">Date</th><th scope="col">Category</th><th scope="col" className="amount">Amount</th><th scope="col"><span className="sr-only">Edit</span></th></tr></thead>
            <tbody>{visible.map(row => <tr key={row.id}><th scope="row"><button className="reason" onClick={() => setEditor(row)}>{row.reason}</button></th><td>{dateLabel(row.spent_on)}</td><td><span className="tag">{row.category}</span></td><td className="amount">{money(row.amount)}</td><td><button className="icon-button" aria-label={'Edit ' + row.reason} onClick={() => setEditor(row)}><Pencil size={16}/></button></td></tr>)}</tbody>
          </table></div> : <div className="empty"><Wrench size={24}/><p>{searchingReceipts ? 'Checking receipt names…' : rows.length ? 'No expenses match your filters.' : 'No expenses to show.'}</p></div>}
        </section>
      </>}
      </>}
      {editor && <ExpenseEditor row={editor.id ? editor : null} userId={user?.id || 'demo'} close={() => setEditor(null)} refresh={refresh}/>}
    </main>
  </div>;
}
