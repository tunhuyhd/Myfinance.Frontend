'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AreaChart, Area, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Plus, ArrowUpRight, ArrowDownRight, ArrowRightLeft } from 'lucide-react';
import { format, startOfWeek } from 'date-fns';
import Link from 'next/link';
import { reportsService } from '@/services/reports.service';
import { transactionService } from '@/services/transactions.service';
import { budgetService } from '@/services/budgets.service';
import { formatCurrency } from '@/lib/utils';
import { transactionsForMonth } from '@/lib/transaction-links';
import { CreateTransactionModal } from '@/components/transactions/CreateTransactionModal';
import { ErrorState, LoadingState } from '@/components/ui/QueryState';

export default function DashboardPage() {
  const [createOpen, setCreateOpen] = useState(false);
  const [period, setPeriod] = useState('month');
  const summary = useQuery({ queryKey: ['dashboardSummary'], queryFn: () => reportsService.getDashboardSummary() });
  const recent = useQuery({ queryKey: ['transactions', { page: 1, pageSize: 5 }], queryFn: () => transactionService.getTransactions({ page: 1, pageSize: 5 }) });
  const monthly = useQuery({ queryKey: ['monthlyReports'], queryFn: reportsService.getMonthlyReport, enabled: period === 'year' });
  const month = summary.data?.month;
  const year = summary.data?.year;
  const budgets = useQuery({ queryKey: ['budgets', month, year], queryFn: () => budgetService.getBudgets(month!, year!), enabled: !!month && !!year });
  const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd');
  const chart = period === 'year' ? [...(monthly.data ?? [])].sort((a,b) => a.year - b.year || a.month - b.month).map(item => ({ name: `${item.month}/${item.year}`, income: item.income, expense: item.expense }))
    : (summary.data?.dailyTrend ?? []).filter(day => period !== 'week' || day.date >= weekStart).map(day => ({ name: day.date.slice(5).split('-').reverse().join('/'), income: day.income, expense: day.expense }));
  const budgetLimit = budgets.data?.reduce((sum, item) => sum + item.limitAmount, 0) ?? 0;
  const budgetSpent = budgets.data?.reduce((sum, item) => sum + item.spentAmount, 0) ?? 0;
  const topCategory = [...(summary.data?.topExpenseCategories ?? [])].sort((a,b) => b.amount - a.amount)[0];
  const data = summary.data;
  return <div className="space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-2xl font-bold tracking-tight text-slate-900">Tổng quan tài chính</h1><p className="mt-1 text-sm text-slate-600">Số dư hiện tại và dòng tiền tháng này.</p></div>
      <button onClick={() => setCreateOpen(true)} className="app-primary"><Plus className="h-4 w-4" />Thêm giao dịch</button>
    </header>
    {summary.isLoading ? <LoadingState /> : summary.error ? <ErrorState message="Không thể tải tổng quan tài chính. Số dư chưa được xác nhận." onRetry={() => void summary.refetch()} /> : data && <>
      <section aria-label="Tình hình tài chính" className="grid gap-3 sm:grid-cols-3">
        <Link href="/accounts" className="rounded-2xl bg-slate-900 p-5 text-white"><p className="text-sm text-slate-300">Tổng số dư</p><p className="mt-2 break-words text-2xl font-bold tabular-nums">{formatCurrency(data.totalBalance)}</p><p className="mt-3 text-xs text-slate-300">Tất cả tài khoản →</p></Link>
        <Link href={transactionsForMonth(data.month, data.year, 1)} className="app-panel"><p className="text-sm text-slate-600">Thu nhập tháng {data.month}/{data.year}</p><p className="mt-2 break-words text-2xl font-bold tabular-nums text-emerald-700">{formatCurrency(data.totalIncome)}</p><p className="mt-3 text-xs text-slate-600">Xem khoản thu →</p></Link>
        <Link href={transactionsForMonth(data.month, data.year, 2)} className="app-panel"><p className="text-sm text-slate-600">Chi tiêu tháng {data.month}/{data.year}</p><p className="mt-2 break-words text-2xl font-bold tabular-nums text-slate-900">{formatCurrency(data.totalExpense)}</p><p className="mt-3 text-xs text-slate-600">Xem khoản chi →</p></Link>
      </section>
      <p className="text-xs text-slate-500">Dữ liệu lấy thành công lúc {format(new Date(summary.dataUpdatedAt), 'HH:mm:ss dd/MM/yyyy')}{summary.isFetching ? ' · Đang cập nhật…' : ''}</p>
      <section aria-label="Điểm cần chú ý" className="app-panel space-y-3">
        <h2 className="font-bold text-slate-900">Tháng này cần chú ý gì?</h2>
        <p className="text-sm text-slate-700">{data.totalIncome >= data.totalExpense ? 'Thu nhập còn lại sau chi tiêu: ' : 'Chi tiêu đang vượt thu nhập: '}<strong className="tabular-nums">{formatCurrency(Math.abs(data.totalIncome - data.totalExpense))}</strong>.</p>
        {topCategory && <p className="text-sm text-slate-700">Chi nhiều nhất cho <strong>{topCategory.categoryName}</strong>: <strong className="tabular-nums">{formatCurrency(topCategory.amount)}</strong>. <Link href="/reports" className="font-semibold underline underline-offset-4">Xem phân tích</Link></p>}
        {budgets.isLoading ? <p className="text-sm text-slate-600">Đang tải ngân sách…</p> : budgets.error ? <ErrorState message="Không tải được ngân sách tháng này." onRetry={() => void budgets.refetch()} /> : budgets.data?.length ?
          <p className="text-sm text-slate-700">{budgetSpent > budgetLimit ? 'Vượt ngân sách đã lập: ' : 'Còn trong ngân sách đã lập: '}<strong className="tabular-nums">{formatCurrency(Math.abs(budgetLimit - budgetSpent))}</strong>. <Link href="/budgets" className="font-semibold underline underline-offset-4">Kiểm tra ngân sách</Link></p> : <p className="text-sm text-slate-600">Chưa lập ngân sách tháng này. <Link href="/budgets" className="font-semibold underline underline-offset-4">Đặt giới hạn chi tiêu</Link></p>}
      </section>
      <section className="app-panel">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="font-bold text-slate-900">Xu hướng thu / chi</h2>
          <select aria-label="Chọn khoảng thời gian biểu đồ" value={period} onChange={event => setPeriod(event.target.value)} className="min-h-11 rounded-xl border border-slate-200 px-3 text-sm"><option value="week">Tuần này</option><option value="month">Tháng này</option><option value="year">12 tháng báo cáo</option></select>
        </div>
        {period === 'year' && monthly.isLoading ? <LoadingState /> : period === 'year' && monthly.error ? <ErrorState onRetry={() => void monthly.refetch()} /> : !chart.length ? <p className="py-12 text-center text-sm text-slate-600">Chưa có giao dịch trong khoảng thời gian này.</p> : <>
          <p className="mb-3 text-xs text-slate-600">Đơn vị: đồng · Thu nhập màu xanh, chi tiêu màu đỏ</p>
          <div className="h-64 min-w-0" role="img" aria-label="Biểu đồ xu hướng thu nhập và chi tiêu"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chart} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
            <XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis width={55} tick={{ fontSize: 11 }} tickFormatter={value => new Intl.NumberFormat('vi-VN', { notation: 'compact' }).format(value)} />
            <Tooltip formatter={value => formatCurrency(Number(value ?? 0))} /><Area dataKey="income" name="Thu nhập" stroke="#047857" fill="#d1fae5" isAnimationActive={false} /><Area dataKey="expense" name="Chi tiêu" stroke="#b91c1c" fill="#fee2e2" isAnimationActive={false} />
          </AreaChart></ResponsiveContainer></div>
        </>}
      </section>
    </>}
    <section className="app-panel">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-bold text-slate-900">Giao dịch gần đây</h2><Link href="/transactions" className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">Xem tất cả</Link></div>
      {recent.isLoading ? <LoadingState /> : recent.error ? <ErrorState message="Không tải được giao dịch gần đây." onRetry={() => void recent.refetch()} /> : !recent.data?.items.length ? <div className="py-6 text-center"><p className="text-sm text-slate-600">Chưa có giao dịch nào.</p><button onClick={() => setCreateOpen(true)} className="app-secondary mt-3">Ghi giao dịch đầu tiên</button></div> : <ul className="divide-y divide-slate-100">
        {recent.data.items.map(tx => <li key={tx.id}><Link href={`/transactions?search=${encodeURIComponent(tx.description)}`} className="flex flex-wrap items-center justify-between gap-3 py-4">
          <span className="flex min-w-0 items-center gap-3"><span className="rounded-xl bg-slate-100 p-2 text-slate-600">{tx.type === 3 ? <ArrowRightLeft className="h-4 w-4" /> : tx.type === 1 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}</span><span className="min-w-0"><span className="block break-words text-sm font-semibold">{tx.description}</span><span className="mt-1 block text-xs text-slate-600">{tx.accountName} · {format(new Date(tx.transactionDate), 'dd/MM/yyyy')}</span></span></span>
          <span className={`ml-auto whitespace-nowrap text-sm font-bold tabular-nums ${tx.type === 1 ? 'text-emerald-700' : 'text-slate-900'}`}>{tx.type === 1 ? '+' : tx.type === 2 ? '−' : ''}{formatCurrency(tx.amount)}</span>
        </Link></li>)}
      </ul>}
    </section>
    <CreateTransactionModal isOpen={createOpen} onClose={() => setCreateOpen(false)} />
  </div>;
}
