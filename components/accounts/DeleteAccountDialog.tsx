'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { accountService, Account } from '@/services/accounts.service';
import { toast } from 'sonner';
import { Loader2, AlertTriangle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { errorMessage } from '@/lib/error-message';

interface DeleteAccountDialogProps {
  isOpen: boolean;
  onClose: () => void;
  account: Account | null;
}

export function DeleteAccountDialog({ isOpen, onClose, account }: DeleteAccountDialogProps) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => accountService.deleteAccount(account!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      for (const key of ['dashboardSummary', 'transactions', 'account-transactions', 'budgets', 'reports', 'monthlyReports']) {
        void queryClient.invalidateQueries({ queryKey: [key] });
      }
      toast.success('Xóa tài khoản thành công!');
      onClose();
    },
    onError: (error: unknown) => {
      toast.error(errorMessage(error, 'Có lỗi xảy ra khi xóa!'));
    },
  });

  if (!isOpen || !account) return null;

  return (
    <Modal title="Xóa tài khoản" onClose={onClose} busy={mutation.isPending}>
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-slate-200">
        <div className="p-6 text-center">
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100 mb-6">
            <AlertTriangle className="h-8 w-8 text-red-600" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 tracking-tight mb-2">
            Xóa ví “{account.name}”?
          </h3>
          <p className="text-sm font-medium text-slate-500 mb-6">
            Hành động này sẽ xóa hoàn toàn ví của bạn. Tất cả các giao dịch thu/chi liên quan đến ví này cũng có thể bị mất. Bạn không thể hoàn tác hành động này.
          </p>

          <div className="flex gap-3 justify-center">
            <button
              onClick={onClose}
              disabled={mutation.isPending}
              className="flex-1 px-5 py-3 text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors disabled:opacity-70"
            >
              Hủy
            </button>
            <button
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
              className="flex-1 flex items-center justify-center px-5 py-3 text-sm font-bold text-[var(--on-brand)] bg-red-500 hover:bg-red-600 rounded-xl transition-all disabled:opacity-70 shadow-md shadow-red-500/20 hover:-translate-y-0.5 active:translate-y-0"
            >
              {mutation.isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                'Xóa ví'
              )}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
