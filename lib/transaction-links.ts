export function transactionsForMonth(month: number, year: number, type?: number) {
  const lastDay = new Date(year, month, 0).getDate();
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  const params = new URLSearchParams({ from: `${prefix}-01`, to: `${prefix}-${lastDay}` });
  if (type) params.set('type', String(type));
  return `/transactions?${params}`;
}
