'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { budgetService, Budget } from '@/services/budgets.service';
import { formatCurrency } from '@/lib/utils';
import { transactionsForMonth } from '@/lib/transaction-links';
import { ChevronLeft, ChevronRight, Plus, Pencil, Trash2, Copy } from 'lucide-react';
import { BudgetFormModal } from '@/components/budgets/BudgetFormModal';
import { DeleteBudgetDialog } from '@/components/budgets/DeleteBudgetDialog';
import { LoadingState, ErrorState } from '@/components/ui/QueryState';
import { toast } from 'sonner';
import Link from 'next/link';

export default function BudgetsPage() {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const month = date.getMonth() + 1;
  const year = date.getFullYear();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [deleting, setDeleting] = useState<Budget | null>(null);
  const query = useQuery({ queryKey: ['budgets', month, year], queryFn: () => budgetService.getBudgets(month, year) });
  const copy = useMutation({ mutationFn: () => budgetService.copyPreviousMonth(month, year),
    onSuccess: copied => { toast[copied ? 'success' : 'info'](copied ? 'Đã sao chép ngân sách tháng trước.' : 'Tháng trước chưa có ngân sách để sao chép.'); void queryClient.invalidateQueries({ queryKey: ['budgets', month, year] }); },
    onError: () => toast.error('Không thể sao chép ngân sách. Vui lòng thử lại.'),
  });
  const limit = query.data?.reduce((sum, budget) => sum + budget.limitAmount, 0) ?? 0;
  const spent = query.data?.reduce((sum, budget) => sum + budget.spentAmount, 0) ?? 0;
  return <div className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-2xl font-bold tracking-tight">Ngân sách</h1><p className="mt-1 text-sm text-slate-600">Đặt giới hạn và biết khi nào cần điều chỉnh chi tiêu.</p></div>
      <div className="flex items-center gap-2"><button aria-label="Tháng trước" className="app-secondary px-3" disabled={copy.isPending} onClick={() => setDate(new Date(year, month - 2, 1))}><ChevronLeft className="h-4 w-4" /></button><span className="min-w-28 text-center text-sm font-bold">Tháng {month}/{year}</span><button aria-label="Tháng sau" className="app-secondary px-3" disabled={copy.isPending} onClick={() => setDate(new Date(year, month, 1))}><ChevronRight className="h-4 w-4" /></button></div>
    </header>
    <div className="flex flex-wrap gap-2"><button className="app-primary" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="h-4 w-4" />Tạo ngân sách</button>{query.data?.length === 0 && <button className="app-secondary" disabled={copy.isPending} onClick={() => copy.mutate()}><Copy className="h-4 w-4" />{copy.isPending ? 'Đang sao chép…' : 'Sao chép tháng trước'}</button>}</div>
    {query.isLoading ? <LoadingState /> : query.error ? <ErrorState message="Không tải được ngân sách tháng này." onRetry={() => void query.refetch()} /> : !query.data?.length ? <section className="app-panel py-12 text-center"><h2 className="font-bold">Chưa lập ngân sách tháng {month}/{year}</h2><p className="mt-2 text-sm text-slate-600">Tạo ngân sách theo danh mục hoặc sao chép từ tháng trước.</p></section> : <>
      <section aria-label="Tổng hợp ngân sách" className="grid gap-3 sm:grid-cols-3">{[{ label: 'Tổng giới hạn', value: limit }, { label: 'Đã chi trong các danh mục', value: spent }, { label: spent > limit ? 'Đã vượt ngân sách' : 'Còn lại', value: Math.abs(limit - spent) }].map(item => <div key={item.label} className="app-panel"><p className="text-sm text-slate-600">{item.label}</p><p className={`mt-2 break-words text-2xl font-bold tabular-nums ${item.label === 'Đã vượt ngân sách' ? 'text-red-700' : 'text-slate-900'}`}>{formatCurrency(item.value)}</p></div>)}</section>
      <p className="text-xs text-slate-600">Chỉ tính chi tiêu thuộc các danh mục đã lập ngân sách.</p>
      <section aria-label="Ngân sách theo danh mục" className="space-y-3">{query.data.map(budget => {
        const remaining = budget.limitAmount - budget.spentAmount;
        const percent = budget.limitAmount > 0 ? budget.spentAmount / budget.limitAmount * 100 : 0;
        const state = remaining < 0 ? `Vượt ${formatCurrency(-remaining)}` : percent >= 85 ? `Sắp chạm giới hạn · còn ${formatCurrency(remaining)}` : `Còn ${formatCurrency(remaining)}`;
        return <article key={budget.id} className="app-panel space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold">{budget.category.name}</h2><p className={`mt-1 text-sm ${remaining < 0 ? 'font-semibold text-red-700' : percent >= 85 ? 'text-amber-800' : 'text-slate-600'}`}>{state}</p></div>
            <div className="flex gap-1"><button aria-label={`Sửa ngân sách ${budget.category.name}`} className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-slate-100" onClick={() => { setEditing(budget); setFormOpen(true); }}><Pencil className="h-4 w-4" /></button><button aria-label={`Xóa ngân sách ${budget.category.name}`} className="flex h-11 w-11 items-center justify-center rounded-xl text-red-700 hover:bg-red-50" onClick={() => setDeleting(budget)}><Trash2 className="h-4 w-4" /></button></div>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label={`Mức sử dụng ngân sách ${budget.category.name}`} aria-valuenow={Math.min(Math.round(percent), 100)} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${Math.round(percent)}% đã sử dụng`}><div className={`h-full rounded-full ${percent >= 100 ? 'bg-red-600' : percent >= 85 ? 'bg-amber-500' : 'bg-emerald-600'}`} style={{ width: `${Math.min(Math.max(percent, 0), 100)}%` }} /></div>
          <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-600"><span className="tabular-nums">Đã chi {formatCurrency(budget.spentAmount)} / {formatCurrency(budget.limitAmount)}</span><Link href={`${transactionsForMonth(month, year, 2)}&categoryId=${encodeURIComponent(budget.category.id)}`} className="font-semibold underline underline-offset-4">Xem giao dịch →</Link></div>
        </article>;
      })}</section>
    </>}
    <BudgetFormModal isOpen={formOpen} onClose={() => setFormOpen(false)} month={month} year={year} editingBudget={editing} />
    <DeleteBudgetDialog isOpen={!!deleting} budget={deleting} onClose={() => setDeleting(null)} month={month} year={year} />
  </div>;
}
