import React, { useEffect, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { addRepair, deleteRepair, loadRepairs, setRepairCompleted } from '../lib/repairs.js';

export default function RepairTasks() {
  const [tasks, setTasks] = useState(null);
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const draftId = useRef(null);

  async function run(action) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (failure) {
      setError(failure.code === 'PGRST205'
        ? 'Repair to-dos need database setup. Run supabase/repair-tasks.sql and try again.'
        : failure.message);
    } finally {
      setBusy(false);
    }
  }

  function refresh() {
    return run(async () => setTasks(await loadRepairs()));
  }

  useEffect(() => { refresh(); }, []);

  function submit(event) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    draftId.current ??= crypto.randomUUID();
    run(async () => {
      const task = await addRepair(trimmed, draftId.current);
      setTasks(current => [task, ...current.filter(row => row.id !== task.id)]);
      setTitle('');
      draftId.current = null;
    });
  }

  function toggle(task, completed) {
    run(async () => {
      const updated = await setRepairCompleted(task, completed);
      setTasks(current => current.map(row => row.id === updated.id ? updated : row));
    });
  }

  function remove(task) {
    if (!window.confirm('Remove this repair from the list?')) return;
    run(async () => {
      await deleteRepair(task.id);
      setTasks(current => current.filter(row => row.id !== task.id));
    });
  }

  return <>
    <header><div><h1>Repair to-dos</h1><p className="muted">Keep track of repairs you still need to do.</p></div></header>
    <section className="panel repair-list">
      <form className="repair-form" onSubmit={submit}>
        <label>Repair to do<input value={title} onChange={event => setTitle(event.target.value)}
          placeholder="e.g. Replace rear brake pads" required maxLength={160} disabled={busy || !tasks}/></label>
        <button className="primary" disabled={busy || !tasks || !title.trim()}><Plus size={18}/> Add repair</button>
      </form>
      {error && <p className="error" role="alert">{error} {!tasks && <button onClick={refresh} disabled={busy}>Retry</button>}</p>}
      {tasks ? [false, true].map(completed => {
        const matching = tasks.filter(task => task.completed === completed);
        return <section key={String(completed)}>
          <h2>{completed ? 'Completed' : 'To do'} <span className="muted">({matching.length})</span></h2>
          {matching.length ? <ul>{matching.map(task => <li key={task.id}>
            <label><input type="checkbox" checked={completed} disabled={busy}
              onChange={event => toggle(task, event.target.checked)}/><span>{task.title}</span></label>
            <button className="icon-button" aria-label={'Remove ' + task.title} disabled={busy} onClick={() => remove(task)}><Trash2 size={17}/></button>
          </li>)}</ul> : <p className="muted">{completed ? 'No completed repairs yet.' : 'No repairs on your list.'}</p>}
        </section>;
      }) : busy && <p role="status" className="muted">Loading repair to-dos…</p>}
    </section>
  </>;
}
