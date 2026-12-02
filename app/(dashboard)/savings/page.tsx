'use client';

import { PageHeading } from '@/components/ui/PageHeading';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { savingsService, SavingsGoal } from '@/services/savings.service';
import { formatCurrency } from '@/lib/utils';
import { Plus, Trash2 } from 'lucide-react';
import { SavingsGoalFormModal } from '@/components/savings/SavingsGoalFormModal';
import { AddFundsModal } from '@/components/savings/AddFundsModal';
import { DeleteSavingsGoalDialog } from '@/components/savings/DeleteSavingsGoalDialog';
import { ErrorState, LoadingState } from '@/components/ui/QueryState';
import { differenceInCalendarMonths, format } from 'date-fns';

export default function SavingsPage() {
  const [tab, setTab] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [funding, setFunding] = useState<SavingsGoal | null>(null);
  const [deleting, setDeleting] = useState<SavingsGoal | null>(null);
  const query = useQuery({ queryKey: ['savingsGoals'], queryFn: savingsService.getSavingsGoals });
  const goals = query.data?.filter(goal => goal.status === tab) ?? [];
  const totalSaved = query.data?.filter(goal => goal.status !== 3).reduce((sum, goal) => sum + goal.currentAmount, 0) ?? 0;
  return <div className="space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4"><div><PageHeading>Tiết kiệm</PageHeading><p className="mt-1 text-sm text-slate-600">Theo dõi từng mục tiêu và khoản cần tích lũy tiếp.</p></div><button className="app-primary" onClick={() => setFormOpen(true)}><Plus className="h-4 w-4" />Tạo mục tiêu</button></header>
    {query.isLoading ? <LoadingState /> : query.error ? <ErrorState message="Không tải được mục tiêu tiết kiệm." onRetry={() => void query.refetch()} /> : <>
      <section className="app-panel savings-summary"><p className="text-sm text-[var(--palette-556d42)]">Tổng đã ghi nhận cho các mục tiêu</p><p className="mt-2 break-words text-2xl font-bold tabular-nums">{formatCurrency(totalSaved)}</p><p className="mt-2 text-xs text-slate-600">Khoản tích lũy ở đây được theo dõi riêng, không tự trừ số dư tài khoản.</p></section>
      <div className="flex gap-2 border-b border-slate-200">{[{ id: 1, name: 'Đang tiết kiệm' }, { id: 2, name: 'Đã hoàn thành' }].map(item => <button key={item.id} aria-pressed={tab === item.id} onClick={() => setTab(item.id)} className={`min-h-11 border-b-2 px-3 text-sm ${tab === item.id ? 'border-slate-900 font-bold' : 'border-transparent text-slate-600'}`}>{item.name} ({query.data?.filter(goal => goal.status === item.id).length ?? 0})</button>)}</div>
      {!goals.length ? <section className="app-panel py-12 text-center"><h2 className="font-bold">{tab === 1 ? 'Chưa có mục tiêu đang tiết kiệm' : 'Chưa có mục tiêu hoàn thành'}</h2><p className="mt-2 text-sm text-slate-600">{tab === 1 ? 'Bắt đầu với một khoản nhỏ và mục tiêu rõ ràng.' : 'Các mục tiêu đạt đủ số tiền sẽ xuất hiện tại đây.'}</p>{tab === 1 && <button onClick={() => setFormOpen(true)} className="app-secondary mt-4">Tạo mục tiêu đầu tiên</button>}</section> : <div className="grid gap-4 lg:grid-cols-2">{goals.map(goal => {
        const remaining = Math.max(goal.targetAmount - goal.currentAmount, 0);
        const percent = goal.targetAmount > 0 ? Math.min(goal.currentAmount / goal.targetAmount * 100, 100) : 0;
        const deadline = goal.deadline ? new Date(goal.deadline) : null;
        const validDeadline = deadline && !Number.isNaN(deadline.getTime()) ? deadline : null;
        const months = validDeadline ? Math.max(differenceInCalendarMonths(validDeadline, new Date()) + 1, 1) : null;
        return <article key={goal.id} className="app-panel savings-goal space-y-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="break-words font-bold">{goal.name}</h2><p className="mt-1 text-xs text-slate-600">{validDeadline ? `Hạn ${format(validDeadline, 'dd/MM/yyyy')}` : 'Chưa đặt hạn hoàn thành'}</p></div><button aria-label={`Xóa mục tiêu ${goal.name}`} onClick={() => setDeleting(goal)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-red-700 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button></div>
          <p className="break-words text-xl font-bold tabular-nums">{formatCurrency(goal.currentAmount)} <span className="text-sm font-normal text-slate-600">/ {formatCurrency(goal.targetAmount)}</span></p>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label={`Tiến độ ${goal.name}`} aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-[var(--palette-69815d)]" style={{ width: `${Math.max(percent, 0)}%` }} /></div>
          {goal.status === 2 ? <p className="text-sm font-semibold text-emerald-700">Đã hoàn thành mục tiêu</p> : <><p className="text-sm text-slate-600">Cần thêm <strong>{formatCurrency(remaining)}</strong>{months ? ` · khoảng ${formatCurrency(Math.ceil(remaining / months))}/tháng` : ''}.</p><button className="app-secondary w-full" onClick={() => setFunding(goal)}><Plus className="h-4 w-4" />Ghi nhận tích lũy</button></>}
        </article>;
      })}</div>}
    </>}
    <SavingsGoalFormModal isOpen={formOpen} onClose={() => setFormOpen(false)} />
    <AddFundsModal isOpen={!!funding} goal={funding} onClose={() => setFunding(null)} />
    <DeleteSavingsGoalDialog isOpen={!!deleting} goal={deleting} onClose={() => setDeleting(null)} />
  </div>;
}
