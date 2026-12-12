export const categories = ['Servicing', 'Engine', 'Electrical', 'Tyres & wheels', 'Brakes', 'Bodywork', 'Other'];
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export const money = amount => 'LKR ' + Number(amount).toLocaleString('en-LK', { maximumFractionDigits: 2 });
export const dateLabel = date => new Date(date + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const sum = rows => rows.reduce((total, row) => total + Math.round(Number(row.amount) * 100), 0) / 100;
