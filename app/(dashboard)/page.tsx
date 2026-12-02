'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AreaChart, Area, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Plus, ArrowUpRight, ArrowDownRight, ArrowRightLeft, Wallet, MoveUpRight, CircleCheck, CircleAlert } from 'lucide-react';
import { format, startOfWeek } from 'date-fns';
import Link from 'next/link';
import { reportsService } from '@/services/reports.service';
import { transactionService } from '@/services/transactions.service';
import { budgetService } from '@/services/budgets.service';
import { formatCurrency } from '@/lib/utils';
import { transactionsForMonth } from '@/lib/transaction-links';
import { CreateTransactionModal } from '@/components/transactions/CreateTransactionModal';
import { ErrorState, LoadingState } from '@/components/ui/QueryState';
import { PageHeading } from '@/components/ui/PageHeading';
import { Select } from '@/components/ui/Select';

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
  const expenseRatio = data && data.totalIncome > 0 ? data.totalExpense / data.totalIncome * 100 : null;
  return <div className="space-y-6 journal-dashboard">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div><PageHeading>Tổng quan tài chính</PageHeading><p className="mt-2 text-sm text-slate-600">Một góc nhìn rõ ràng cho những quyết định mỗi ngày.</p></div>
      <button onClick={() => setCreateOpen(true)} className="app-primary"><Plus className="h-4 w-4" />Thêm giao dịch</button>
    </header>
    {summary.isLoading ? <LoadingState /> : summary.error ? <ErrorState message="Không thể tải tổng quan tài chính. Số dư chưa được xác nhận." onRetry={() => void summary.refetch()} /> : data && <>
      <section aria-label="Tình hình tài chính" className="journal-overview">
        <Link href="/accounts" className="balance-cover">
          <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-sm font-medium"><Wallet className="h-4 w-4" />Tổng số dư</span><span className="cover-arrow"><MoveUpRight className="h-5 w-5" /></span></div>
          <p className="cover-amount">{formatCurrency(data.totalBalance)}</p>
          <div className="cover-bottom"><span>Tất cả tài khoản</span><span className="cover-seal">MF</span></div>
        </Link>
        <div className="cashflow-sheet">
          <div className="mb-5 flex items-center justify-between gap-2"><h2 className="font-semibold">Dòng tiền tháng {data.month}/{data.year}</h2><span className="journal-date">{data.month.toString().padStart(2, '0')} / {data.year}</span></div>
          <div className="cashflow-numbers">
            <Link href={transactionsForMonth(data.month, data.year, 1)}><span className="cashflow-label"><ArrowUpRight className="h-4 w-4" />Thu nhập</span><strong className="text-[var(--palette-236b50)]">{formatCurrency(data.totalIncome)}</strong></Link>
            <Link href={transactionsForMonth(data.month, data.year, 2)}><span className="cashflow-label"><ArrowDownRight className="h-4 w-4" />Chi tiêu</span><strong className="text-[var(--palette-b65c45)]">{formatCurrency(data.totalExpense)}</strong></Link>
          </div>
          <div className="spend-rail" aria-hidden="true"><span style={{ width: `${Math.min(Math.max(expenseRatio ?? (data.totalExpense > 0 ? 100 : 0), 0), 100)}%` }} /></div>
          <p className="mt-3 text-xs leading-5 text-slate-600">{expenseRatio !== null ? `Chi tiêu bằng ${expenseRatio.toFixed(1)}% thu nhập trong tháng.` : 'Chưa có khoản thu để tính tỷ lệ chi tiêu.'} <Link href="/reports" className="font-semibold underline underline-offset-4">Xem báo cáo</Link></p>
        </div>
      </section>
      <p className="journal-updated">Dữ liệu lấy thành công lúc {format(new Date(summary.dataUpdatedAt), 'HH:mm:ss dd/MM/yyyy')}{summary.isFetching ? ' · Đang cập nhật…' : ''}</p>
      <div className="journal-workspace">
        <section className="app-panel journal-chart">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="section-heading">Xu hướng thu / chi</h2>
            <Select compact aria-label="Chọn khoảng thời gian biểu đồ" value={period} onValueChange={setPeriod}><option value="week">Tuần này</option><option value="month">Tháng này</option><option value="year">12 tháng báo cáo</option></Select>
          </div>
          {period === 'year' && monthly.isLoading ? <LoadingState /> : period === 'year' && monthly.error ? <ErrorState onRetry={() => void monthly.refetch()} /> : !chart.length ? <p className="py-12 text-center text-sm text-slate-600">Chưa có giao dịch trong khoảng thời gian này.</p> : <>
            <div className="mb-5 flex flex-wrap gap-4 text-xs text-slate-600"><span className="chart-key"><i className="bg-[var(--palette-2e785a)]" />Thu nhập</span><span className="chart-key"><i className="bg-[var(--palette-d17b61)]" />Chi tiêu</span><span>Đơn vị: đồng</span></div>
            <div className="h-64 min-w-0" role="img" aria-label="Biểu đồ xu hướng thu nhập và chi tiêu"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chart} margin={{ left: 0, right: 10, top: 8, bottom: 0 }}>
              <CartesianGrid stroke="var(--palette-eceee8)" strokeDasharray="4 5" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis width={55} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={value => new Intl.NumberFormat('vi-VN', { notation: 'compact' }).format(value)} />
              <Tooltip formatter={value => formatCurrency(Number(value ?? 0))} contentStyle={{ borderRadius: 12, border: '1px solid var(--palette-dce5da)', boxShadow: '0 8px 24px -12px #183f2833' }} /><Area dataKey="income" name="Thu nhập" stroke="var(--palette-2e785a)" strokeWidth={2.5} fill="var(--palette-e5f1e8)" isAnimationActive={false} /><Area dataKey="expense" name="Chi tiêu" stroke="var(--palette-d17b61)" strokeWidth={2} fill="var(--palette-faeee5)" isAnimationActive={false} />
            </AreaChart></ResponsiveContainer></div>
          </>}
        </section>
        <section aria-label="Điểm cần chú ý" className="daily-brief">
          <span className="brief-icon">{budgetSpent > budgetLimit && budgetLimit > 0 ? <CircleAlert className="h-6 w-6" /> : <CircleCheck className="h-6 w-6" />}</span>
          <h2 className="section-heading mt-4">Tháng này cần chú ý gì?</h2>
          <p className="brief-net-label">{data.totalIncome >= data.totalExpense ? 'Thu nhập còn lại sau chi tiêu' : 'Chi tiêu vượt thu nhập'}</p>
          <p className="brief-net">{formatCurrency(Math.abs(data.totalIncome - data.totalExpense))}</p>
          {topCategory && <p className="brief-line">Chi nhiều nhất cho <strong>{topCategory.categoryName}</strong>: <strong>{formatCurrency(topCategory.amount)}</strong>. <Link href="/reports" className="underline underline-offset-4">Xem phân tích</Link></p>}
          {budgets.isLoading ? <p className="brief-line">Đang tải ngân sách…</p> : budgets.error ? <ErrorState message="Không tải được ngân sách tháng này." onRetry={() => void budgets.refetch()} /> : budgets.data?.length ? <p className="brief-line">{budgetSpent > budgetLimit ? 'Vượt ngân sách đã lập: ' : 'Còn trong ngân sách đã lập: '}<strong>{formatCurrency(Math.abs(budgetLimit - budgetSpent))}</strong>. <Link href="/budgets" className="underline underline-offset-4">Kiểm tra ngân sách</Link></p> : <p className="brief-line">Chưa lập ngân sách tháng này. <Link href="/budgets" className="underline underline-offset-4">Đặt giới hạn chi tiêu</Link></p>}
        </section>
      </div>
    </>}
    <section className="app-panel journal-transactions">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="section-heading">Giao dịch gần đây</h2><Link href="/transactions" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[var(--palette-236b50)]">Xem tất cả <MoveUpRight className="h-3.5 w-3.5" /></Link></div>
      {recent.isLoading ? <LoadingState /> : recent.error ? <ErrorState message="Không tải được giao dịch gần đây." onRetry={() => void recent.refetch()} /> : !recent.data?.items.length ? <div className="py-6 text-center"><p className="text-sm text-slate-600">Chưa có giao dịch nào.</p><button onClick={() => setCreateOpen(true)} className="app-secondary mt-3">Ghi giao dịch đầu tiên</button></div> : <ul className="divide-y divide-[var(--palette-edf0e9)]">
        {recent.data.items.map(tx => <li key={tx.id}><Link href={`/transactions?search=${encodeURIComponent(tx.description)}`} className="recent-journal-row">
          <span className="flex min-w-0 items-center gap-3"><span className={`transaction-stamp ${tx.type === 1 ? 'stamp-income' : tx.type === 3 ? 'stamp-transfer' : 'stamp-expense'}`}>{tx.type === 3 ? <ArrowRightLeft className="h-4 w-4" /> : tx.type === 1 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}</span><span className="min-w-0"><span className="block break-words text-sm font-semibold">{tx.description}</span><span className="mt-1 block text-xs text-slate-600">{tx.accountName} · {format(new Date(tx.transactionDate), 'dd/MM/yyyy')}</span></span></span>
          <span className={`ml-auto whitespace-nowrap text-sm font-bold tabular-nums ${tx.type === 1 ? 'text-[var(--palette-236b50)]' : 'text-[var(--palette-293d31)]'}`}>{tx.type === 1 ? '+' : tx.type === 2 ? '−' : ''}{formatCurrency(tx.amount)}</span>
        </Link></li>)}
      </ul>}
    </section>
    <CreateTransactionModal isOpen={createOpen} onClose={() => setCreateOpen(false)} />
  </div>;
}
