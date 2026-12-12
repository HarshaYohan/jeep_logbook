import { supabase, unwrap } from './supabase.js';

let demoRepairs = [];

export async function loadRepairs() {
  if (!supabase) return demoRepairs;
  const rows = [];
  for (let offset = 0; ; offset += 200) {
    const page = unwrap(await supabase.from('repair_tasks').select('*')
      .order('created_at', { ascending: false }).order('id').range(offset, offset + 199));
    rows.push(...page);
    if (page.length < 200) return rows;
  }
}

export async function addRepair(title, id) {
  if (supabase) {
    return unwrap(await supabase.from('repair_tasks').upsert({ id, title }).select().single());
  }
  const task = { id, title, completed: false };
  demoRepairs = [task, ...demoRepairs.filter(row => row.id !== id)];
  return task;
}

export async function setRepairCompleted(task, completed) {
  if (supabase) {
    return unwrap(await supabase.from('repair_tasks').update({ completed }).eq('id', task.id).select().single());
  }
  const updated = { ...task, completed };
  demoRepairs = demoRepairs.map(row => row.id === task.id ? updated : row);
  return updated;
}

export async function deleteRepair(id) {
  if (supabase) unwrap(await supabase.from('repair_tasks').delete().eq('id', id));
  else demoRepairs = demoRepairs.filter(row => row.id !== id);
}
