import { supabase, unwrap } from './supabase.js';

const examples = [
  ['Engine oil and filter change', 'Servicing', 18500, 2],
  ['Front brake pads', 'Brakes', 24000, 8],
  ['Battery replacement', 'Electrical', 32500, 16],
  ['Wheel alignment and balancing', 'Tyres & wheels', 6500, 22],
  ['Coolant flush', 'Engine', 9500, 38],
  ['Door panel repair', 'Bodywork', 13400, 62],
];
let sampleRows = examples.map(([reason, category, amount, days], index) => ({
  id: 'sample-' + index, spent_on: new Date(Date.now() - days * 86400000).toISOString().slice(0, 10),
  reason, category, amount, notes: ''
}));
const sampleFiles = new Map();
const bucket = () => supabase.storage.from('jeep-receipts');

export async function loadExpenses() {
  if (!supabase) return [...sampleRows].sort((a, b) => b.spent_on.localeCompare(a.spent_on));
  const rows = [];
  for (let offset = 0; ; offset += 200) {
    const page = unwrap(await supabase.from('expenses').select('*')
      .order('spent_on', { ascending: false }).order('id').range(offset, offset + 199));
    rows.push(...page);
    if (page.length < 200) return rows;
  }
}

export async function saveExpense(values, id) {
  if (!supabase) {
    const row = { ...values, id: id || crypto.randomUUID() };
    sampleRows = [...sampleRows.filter(item => item.id !== id), row];
    return row;
  }
  const table = supabase.from('expenses');
  const query = id ? table.update(values).eq('id', id) : table.insert(values);
  return unwrap(await query.select().single());
}

export async function receipts(userId, id) {
  if (!supabase) return sampleFiles.get(id) || [];
  const folder = userId + '/' + id;
  const files = [];
  for (let offset = 0; ; offset += 100) {
    const page = unwrap(await bucket().list(folder, { limit: 100, offset, sortBy: { column: 'name', order: 'asc' } }));
    files.push(...page.filter(file => file.id).map(file => ({
      name: file.name.slice(37), path: folder + '/' + file.name
    })));
    if (page.length < 100) return files;
  }
}

export async function uploadReceipt(userId, id, file, token) {
  const name = file.name.replace(/[^a-zA-Z0-9._ -]/g, '_').slice(-150);
  const path = userId + '/' + id + '/' + token + '_' + name;
  if (!supabase) {
    const files = sampleFiles.get(id) || [];
    sampleFiles.set(id, [...files.filter(item => item.path !== path), { name: file.name, path, file }]);
    return;
  }
  const { error } = await bucket().upload(path, file);
  if (error) {
    const stored = await receipts(userId, id);
    if (!stored.some(item => item.path === path)) throw error;
  }
}

export async function findReceiptExpenses(keyword) {
  if (!supabase) return [...sampleFiles.entries()]
    .filter(([, files]) => files.some(file => file.name.toLocaleLowerCase().includes(keyword)))
    .map(([id]) => id);
  const ids = [];
  for (let offset = 0; ; offset += 200) {
    const page = unwrap(await supabase.rpc('find_receipt_expenses', { keyword })
      .order('expense_id').range(offset, offset + 199));
    ids.push(...page.map(row => row.expense_id));
    if (page.length < 200) return ids;
  }
}
 
export async function openReceipt(receipt) {
  if (receipt.file) return URL.createObjectURL(receipt.file);
  return unwrap(await bucket().createSignedUrl(receipt.path, 90)).signedUrl;
}

export async function removeReceipt(id, receipt) {
  if (supabase) unwrap(await bucket().remove([receipt.path]));
  else sampleFiles.set(id, (sampleFiles.get(id) || []).filter(item => item.path !== receipt.path));
}

export async function removeExpense(userId, id) {
  if (!supabase) {
    sampleFiles.delete(id);
    sampleRows = sampleRows.filter(item => item.id !== id);
    return;
  }
  const files = await receipts(userId, id);
  for (let offset = 0; offset < files.length; offset += 100) {
    unwrap(await bucket().remove(files.slice(offset, offset + 100).map(file => file.path)));
  }
  unwrap(await supabase.from('expenses').delete().eq('id', id));
}
