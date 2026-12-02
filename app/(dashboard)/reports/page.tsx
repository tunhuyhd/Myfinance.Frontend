'use client';

import { Select } from '@/components/ui/Select';

import { MetricCard } from '@/components/ui/MetricCard';
import { ArrowUpRight, ArrowDownRight, Sprout } from 'lucide-react';
import { PageHeading } from '@/components/ui/PageHeading';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import Link from 'next/link';
import { reportsService } from '@/services/reports.service';
import { formatCurrency } from '@/lib/utils';
import { transactionsForMonth } from '@/lib/transaction-links';
import { getCategoryIcon } from '@/constants/categories';
import { ErrorState, LoadingState } from '@/components/ui/QueryState';

export default function ReportsPage() {
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const monthly = useQuery({ queryKey: ['reports', 'monthly'], queryFn: reportsService.getMonthlyReport });
  const reports = [...(monthly.data ?? [])].sort((a,b) => b.year - a.year || b.month - a.month);
  const selected = reports.find(item => `${item.year}-${item.month}` === selectedPeriod) ?? reports[0];
  const categories = useQuery({ queryKey: ['reports', 'category-expenses', selected?.month, selected?.year],
    queryFn: () => reportsService.getCategoryExpenses(selected!.month, selected!.year), enabled: !!selected });
  const previousDate = selected ? new Date(selected.year, selected.month - 2, 1) : null;
  const previous = previousDate ? reports.find(item => item.month === previousDate.getMonth() + 1 && item.year === previousDate.getFullYear()) : undefined;
  const top = [...(categories.data ?? [])].sort((a,b) => b.amount - a.amount)[0];
  const change = selected && previous ? selected.expense - previous.expense : null;
  return <div className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><PageHeading>Báo cáo tài chính</PageHeading><p className="mt-1 text-sm text-slate-600">Hiểu dòng tiền và điều chỉnh chi tiêu theo tháng.</p></div>
      {!!reports.length && <label className="flex flex-col gap-2 text-sm font-semibold">Tháng báo cáo<Select compact aria-label="Chọn tháng báo cáo" className="app-field" value={selected ? `${selected.year}-${selected.month}` : ''} onValueChange={setSelectedPeriod}>
        {reports.map(item => <option key={`${item.year}-${item.month}`} value={`${item.year}-${item.month}`}>Tháng {item.month}/{item.year}</option>)}
      </Select></label>}
    </header>
    {monthly.isLoading ? <LoadingState /> : monthly.error ? <ErrorState message="Không tải được báo cáo tài chính." onRetry={() => void monthly.refetch()} /> : !selected ?
      <section className="app-panel py-12 text-center"><h2 className="font-bold">Chưa có dữ liệu báo cáo</h2><p className="mt-2 text-sm text-slate-600">Ghi giao dịch đầu tiên để bắt đầu phân tích thu chi.</p><Link href="/transactions" className="app-primary mt-4">Đi đến giao dịch</Link></section> : <>
      <section className="grid gap-3 sm:grid-cols-3" aria-label="Tổng hợp tháng báo cáo">
        <MetricCard tone="mint" icon={ArrowUpRight} label="Thu nhập" value={formatCurrency(selected.income)} caption={`Xem giao dịch tháng ${selected.month}/${selected.year} →`} href={transactionsForMonth(selected.month, selected.year, 1)} />
        <MetricCard tone="peach" icon={ArrowDownRight} label="Chi tiêu" value={formatCurrency(selected.expense)} caption={`Xem giao dịch tháng ${selected.month}/${selected.year} →`} href={transactionsForMonth(selected.month, selected.year, 2)} />
        <MetricCard tone="purple" icon={Sprout} label="Thu nhập sau chi tiêu" value={formatCurrency(selected.income - selected.expense)} caption={`Xem giao dịch tháng ${selected.month}/${selected.year} →`} href={transactionsForMonth(selected.month, selected.year)} />
      </section>
      <section className="app-panel insight-panel space-y-3">
        <h2 className="font-bold">Điểm nổi bật tháng {selected.month}/{selected.year}</h2>
        {change !== null ? <p className="text-sm text-slate-700">{change === 0 ? 'Chi tiêu bằng tháng trước.' : <>Chi tiêu {change > 0 ? 'tăng' : 'giảm'} <strong className="tabular-nums">{formatCurrency(Math.abs(change))}</strong>{previous && previous.expense > 0 ? ` (${(Math.abs(change) / previous.expense * 100).toFixed(1)}%)` : ''} so với tháng trước.</>}</p> : <p className="text-sm text-slate-600">Chưa có dữ liệu tháng liền trước để so sánh.</p>}
        {top && !categories.error && <p className="text-sm text-slate-700">Chi nhiều nhất cho <strong>{top.categoryName}</strong>: <strong>{formatCurrency(top.amount)}</strong>, chiếm {top.percentage.toFixed(1)}% tổng chi.</p>}
        <Link className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4" href="/budgets">Điều chỉnh ngân sách chi tiêu →</Link>
      </section>
      <section className="app-panel">
        <h2 className="font-bold">Xu hướng thu / chi theo tháng</h2><p className="mt-1 text-xs text-slate-600">Đơn vị: đồng. Số liệu chi tiết ở bảng bên dưới.</p>
        <div className="mt-5 h-72 min-w-0" role="img" aria-label="Biểu đồ thu chi các tháng"><ResponsiveContainer width="100%" height="100%"><BarChart data={[...reports].reverse().map(item => ({ ...item, name: `${item.month}/${item.year}` }))} margin={{ top: 12, left: 0, right: 4, bottom: 0 }}>
          <XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis width={55} tick={{ fontSize: 11 }} tickFormatter={value => new Intl.NumberFormat('vi-VN', { notation: 'compact' }).format(value)} />
          <Tooltip formatter={value => formatCurrency(Number(value ?? 0))} /><Legend /><Bar dataKey="income" name="Thu nhập" fill="var(--palette-159b83)" radius={[4,4,0,0]} isAnimationActive={false} /><Bar dataKey="expense" name="Chi tiêu" fill="var(--palette-dc7055)" radius={[4,4,0,0]} isAnimationActive={false} />
        </BarChart></ResponsiveContainer></div>
      </section>
      <section className="app-panel">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="font-bold">Chi tiêu theo danh mục · {selected.month}/{selected.year}</h2><Link href={transactionsForMonth(selected.month, selected.year, 2)} className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">Xem khoản chi</Link></div>
        {categories.isLoading ? <LoadingState /> : categories.error ? <ErrorState message="Không tải được chi tiêu theo danh mục." onRetry={() => void categories.refetch()} /> : !categories.data?.length ? <p className="py-8 text-center text-sm text-slate-600">Chưa có khoản chi trong tháng này.</p> : <ul className="space-y-5">{[...categories.data].sort((a,b) => b.amount - a.amount).map(item => {
          const Icon = getCategoryIcon(item.categoryIcon || 'tag');
          return <li key={item.categoryName}><div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm"><span className="flex min-w-0 items-center gap-2"><Icon className="h-4 w-4 shrink-0 text-slate-600" /><span className="break-words font-semibold">{item.categoryName}</span><span className="text-xs text-slate-600">{item.percentage.toFixed(1)}%</span></span><strong className="ml-auto tabular-nums">{formatCurrency(item.amount)}</strong></div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[var(--palette-69815d)]" style={{ width: `${Math.max(0, Math.min(item.percentage, 100))}%` }} /></div></li>;
        })}</ul>}
      </section>
      <section className="app-panel">
        <h2 className="mb-4 font-bold">Chi tiết từng tháng</h2><div className="overflow-x-auto"><table className="w-full min-w-[520px] text-right text-sm tabular-nums"><caption className="sr-only">Thu nhập, chi tiêu và phần còn lại theo tháng</caption><thead className="border-b border-slate-200 text-xs text-slate-600"><tr><th scope="col" className="py-3 text-left">Tháng</th><th scope="col">Thu nhập</th><th scope="col">Chi tiêu</th><th scope="col">Còn lại</th></tr></thead><tbody className="divide-y divide-slate-100">{reports.map(item => <tr key={`${item.year}-${item.month}`}><th scope="row" className="py-4 text-left font-semibold"><Link className="underline underline-offset-4" href={transactionsForMonth(item.month, item.year)}>{item.month}/{item.year}</Link></th><td>{formatCurrency(item.income)}</td><td>{formatCurrency(item.expense)}</td><td className={item.net < 0 ? 'text-red-700' : ''}>{formatCurrency(item.net)}</td></tr>)}</tbody></table></div>
      </section>
    </>}
  </div>;
}
