import React, { useEffect, useState } from 'react';
import { Paperclip, Trash2, X } from 'lucide-react';
import { categories, today } from '../utils/expenses.js';
import { openReceipt, receipts, removeExpense, removeReceipt, saveExpense, uploadReceipt } from '../lib/expenses.js';

export default function ExpenseEditor({ row, userId, close, refresh }) {
  const [id, setId] = useState(row?.id);
  const [files, setFiles] = useState([]);
  const [pending, setPending] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(Boolean(row));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const dialog = React.useRef(null);

  useEffect(() => {
    dialog.current.showModal();
  }, []);
  useEffect(() => {
    if (!id) return;
    let active = true;
    receipts(userId, id).then(result => { if (active) setFiles(result); })
      .catch(failure => { if (active) setError(failure.message); })
      .finally(() => { if (active) setReading(false); });
    return () => { active = false; };
  }, [id, userId]);

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = { spent_on: form.get('spent_on'), reason: form.get('reason').trim(), amount: form.get('amount'), category: form.get('category'), notes: form.get('notes').trim() };
    if (!values.reason) return setError('Enter a reason for this expense.');
    setBusy(true);
    setError('');
    let saved;
    try {
      saved = await saveExpense(values, id);
      setId(saved.id);
      refresh();
      for (const item of pending) {
        await uploadReceipt(userId, saved.id, item.file, item.token);
        setPending(list => list.filter(candidate => candidate.token !== item.token));
      }
      close();
    } catch (failure) {
      setError((saved ? 'Expense saved. Receipt upload failed. Try saving again to upload the remaining files. ' : '') + failure.message);
      if (saved) {
        try { setFiles(await receipts(userId, saved.id)); } catch { /* Keep the upload error visible. */ }
      }
    } finally {
      setBusy(false);
    }
  }

  async function view(file) {
    const tab = window.open('about:blank', '_blank');
    if (!tab) return setError('Allow pop-ups to open receipts.');
    tab.opener = null;
    try {
      const url = await openReceipt(file);
      tab.location.replace(url);
      if (file.file) setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (failure) {
      tab.close();
      setError(failure.message);
    }
  }

  async function remove(file) {
    setBusy(true);
    setError('');
    try {
      if (file) {
        await removeReceipt(id, file);
        setFiles(list => list.filter(item => item.path !== file.path));
      } else {
        await removeExpense(userId, id);
        refresh();
        close();
      }
    } catch (failure) {
      setError(failure.message);
      if (!file) {
        try { setFiles(await receipts(userId, id)); } catch { /* Keep the deletion error visible. */ }
      }
    } finally {
      setBusy(false);
    }
  }

  function selectFiles(event) {
    const selection = Array.from(event.target.files);
    event.target.value = '';
    if (selection.some(file => !['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10485760 || !file.size)) {
      return setError('Choose a PDF, JPEG, PNG, or WebP file up to 10 MB.');
    }
    setError('');
    setPending(list => [...list, ...selection.map(file => ({ file, token: crypto.randomUUID() }))]);
  }

  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); if (!busy) close(); }} aria-labelledby="editor-title">
    <form className="form" onSubmit={submit}>
      <div className="editor-head"><h2 id="editor-title">{id ? 'Edit expense' : 'Add expense'}</h2><button type="button" className="icon-button" aria-label="Close" disabled={busy} onClick={close}><X size={20}/></button></div>
      <fieldset disabled={busy}>
        <label>Reason<input name="reason" placeholder="e.g. Engine oil and filter change" defaultValue={row?.reason} required maxLength={160}/></label>
        <div className="form-grid">
          <label>Date<input type="date" name="spent_on" defaultValue={row?.spent_on || today()} required/></label>
          <label>Amount (LKR)<input type="number" name="amount" min="0.01" max="9999999999.99" step="0.01" defaultValue={row?.amount} required/></label>
        </div>
        <label>Category<select name="category" defaultValue={row?.category || 'Servicing'}>{categories.map(category => <option key={category}>{category}</option>)}</select></label>
        <label>Notes <span className="muted">(optional)</span><textarea name="notes" rows="2" maxLength={2000} defaultValue={row?.notes}/></label>
        <label className="upload"><span><Paperclip size={17}/> Attach receipts</span><small>PDF, JPEG, PNG or WebP · 10 MB each</small>
          <input aria-label="Attach receipts" type="file" multiple accept="application/pdf,image/jpeg,image/png,image/webp" onChange={selectFiles}/>
        </label>
        {reading && <p className="muted">Loading receipts…</p>}
        {(files.length > 0 || pending.length > 0) && <ul className="files">
          {files.map(file => <li key={file.path}><button type="button" className="text-button" onClick={() => view(file)}>{file.name}</button><button type="button" className="icon-button" aria-label={'Remove ' + file.name} onClick={() => { if (window.confirm('Remove this receipt?')) remove(file); }}><Trash2 size={16}/></button></li>)}
          {pending.map(item => <li key={item.token}><span>{item.file.name}</span><button type="button" className="icon-button" aria-label={'Remove pending file ' + item.file.name} onClick={() => setPending(list => list.filter(file => file.token !== item.token))}><X size={16}/></button></li>)}
        </ul>}
      </fieldset>
      {error && <p className="error" role="alert">{error}</p>}
      {confirmDelete ? <div className="delete-row"><p>Delete this expense and all its receipts?</p><button type="button" disabled={busy} onClick={() => setConfirmDelete(false)}>Cancel</button><button type="button" className="danger" disabled={busy} onClick={() => remove()}>Delete</button></div> :
        <div className="actions">{id && <button type="button" className="delete-link" disabled={busy} onClick={() => setConfirmDelete(true)}><Trash2 size={16}/> Delete expense</button>}<button className="primary" disabled={busy || reading}>{busy ? 'Working…' : 'Save expense'}</button></div>}
    </form>
  </dialog>;
}
