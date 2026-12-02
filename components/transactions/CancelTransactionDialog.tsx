'use client';

import { useEffect, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { Transaction, transactionService } from '@/services/transactions.service';
import { formatCurrency } from '@/lib/utils';

export function CancelTransactionDialog({ transaction, onClose }: {
  transaction: Transaction;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => transactionService.deleteTransaction(transaction.id),
    onSuccess: () => {
      for (const key of ['transactions', 'account-transactions', 'accounts', 'budgets', 'dashboardSummary', 'monthlyReports', 'reports']) {
        void queryClient.invalidateQueries({ queryKey: [key] });
      }
      toast.success('Đã hủy giao dịch và cập nhật số dư.');
      onClose();
    },
    onError: () => toast.error('Không thể hủy giao dịch. Vui lòng thử lại.'),
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cancel-transaction-title"
      aria-describedby="cancel-transaction-description"
      aria-busy={mutation.isPending}
      onCancel={(event) => {
        event.preventDefault();
        if (!mutation.isPending) onClose();
      }}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 backdrop:bg-indigo-600/40"
    >
      <h2 id="cancel-transaction-title" className="text-xl font-bold">Hủy giao dịch?</h2>
      <p className="mt-3 break-words font-semibold">{transaction.description}</p>
      <p className="mt-1 text-sm text-slate-600">
        {formatCurrency(transaction.amount)} · {transaction.accountName}
        {transaction.type === 3 && ` → ${transaction.toAccountName}`}
      </p>
      <p id="cancel-transaction-description" className="mt-4 text-sm leading-6 text-slate-600">
        Giao dịch sẽ bị xóa khỏi lịch sử. {transaction.type === 3
          ? 'Số dư cả hai tài khoản sẽ được hoàn lại như trước giao dịch.'
          : 'Số dư tài khoản sẽ được hoàn lại như trước giao dịch.'}
        {transaction.type === 2 && ' Chi tiêu trong ngân sách tháng của giao dịch sẽ được giảm tương ứng.'}
        {' '}Thao tác này không thể hoàn tác.
      </p>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button autoFocus disabled={mutation.isPending} onClick={onClose}
          className="min-h-11 rounded-xl bg-slate-100 px-4 py-2 text-sm font-bold hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-60">
          Giữ giao dịch
        </button>
        <button disabled={mutation.isPending} onClick={() => mutation.mutate()}
          className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-[var(--on-brand)] hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-60">
          {mutation.isPending && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" />}
          {mutation.isPending ? 'Đang hủy…' : 'Hủy giao dịch'}
        </button>
      </div>
    </dialog>
  );
}
