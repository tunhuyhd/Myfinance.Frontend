'use client';

import { Select } from '@/components/ui/Select';

import { Controller, useForm, useWatch } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { transactionService, CreateTransactionRequest } from '@/services/transactions.service';
import { accountService } from '@/services/accounts.service';
import { categoryService } from '@/services/categories.service';
import { useAuthStore } from '@/store/auth.store';
import { toast } from 'sonner';
import { Loader2, X, Plus } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { format } from 'date-fns';
import Link from 'next/link';
import { Modal } from '@/components/ui/Modal';
import { ErrorState, LoadingState } from '@/components/ui/QueryState';

interface Props { isOpen: boolean; onClose: () => void; }
interface Values { type: number; amount: string; accountId: string; categoryId: string; toAccountId: string; transactionDate: string; description: string; }

export function CreateTransactionModal({ isOpen, onClose }: Props) {
  return isOpen ? <TransactionForm onClose={onClose} /> : null;
}

function TransactionForm({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const userId = useAuthStore(state => state.user?.id);
  const rememberKey = `transaction-preferences:${userId ?? 'local'}`;
  const saveNext = useRef(false);
  const form = useForm<Values>({ defaultValues: {
    type: 2, amount: '', accountId: '', categoryId: '', toAccountId: '',
    transactionDate: format(new Date(), 'yyyy-MM-dd'), description: '',
  } });
  const { register, handleSubmit, setValue, getValues, reset, resetField, setFocus, formState: { errors, isDirty } } = form;
  const type = useWatch({ control: form.control, name: 'type' });
  const accountId = useWatch({ control: form.control, name: 'accountId' });
  const accounts = useQuery({ queryKey: ['accounts'], queryFn: accountService.getAccounts });
  const categories = useQuery({ queryKey: ['categories', type], queryFn: () => categoryService.getCategories(type), enabled: type !== 3 });
  useEffect(() => {
    if (!accounts.data?.length || getValues('accountId')) return;
    let remembered: string | null = null;
    try { remembered = localStorage.getItem(rememberKey); } catch { /* Storage can be unavailable. */ }
    const preferred = accounts.data.find(account => account.id === remembered) ?? accounts.data.find(account => account.isDefault) ?? accounts.data[0];
    resetField('accountId', { defaultValue: preferred.id });
  }, [accounts.data, getValues, resetField, rememberKey]);

  const mutation = useMutation({
    mutationFn: (data: CreateTransactionRequest) => transactionService.createTransaction(data),
    onSuccess: (_, saved) => {
      for (const key of ['transactions', 'account-transactions', 'accounts', 'budgets', 'dashboardSummary', 'monthlyReports', 'reports']) {
        void queryClient.invalidateQueries({ queryKey: [key] });
      }
      try { localStorage.setItem(rememberKey, saved.accountId); } catch { /* Form remains usable without storage. */ }
      toast.success('Đã lưu giao dịch.');
      if (saveNext.current) {
        reset({ ...getValues(), amount: '', description: '' });
        requestAnimationFrame(() => setFocus('amount'));
      } else onClose();
    },
    onError: () => toast.error('Không thể lưu giao dịch. Dữ liệu đã nhập được giữ lại, vui lòng thử lại.'),
  });
  function requestClose() {
    if (!mutation.isPending && (!isDirty || window.confirm('Bạn có thay đổi chưa lưu. Đóng và bỏ các thay đổi này?'))) onClose();
  }
  function submit(values: Values) {
    if (mutation.isPending) return;
    mutation.mutate({ ...values, amount: Number(values.amount), description: values.description.trim(),
      categoryId: type === 3 ? undefined : values.categoryId,
      toAccountId: type === 3 ? values.toAccountId : undefined,
      transactionDate: `${values.transactionDate}T12:00:00`,
    });
  }
  const disabled = mutation.isPending || accounts.isLoading || !!accounts.error || !accounts.data?.length || (type !== 3 && (categories.isLoading || !!categories.error));
  return <Modal title="Thêm giao dịch" onClose={requestClose} busy={mutation.isPending} wide>
    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-6">
      <h2 className="text-lg font-bold">Thêm giao dịch</h2>
      <button aria-label="Đóng biểu mẫu giao dịch" disabled={mutation.isPending} onClick={requestClose} className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-slate-100"><X className="h-5 w-5" /></button>
    </div>
    <form onSubmit={handleSubmit(submit)} className="space-y-4 p-4 sm:p-6" noValidate>
      <fieldset disabled={mutation.isPending} className="space-y-4 disabled:opacity-70">
        <legend className="sr-only">Thông tin giao dịch</legend>
        <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
          {[{ id: 2, label: 'Chi tiền' }, { id: 1, label: 'Thu tiền' }, { id: 3, label: 'Chuyển tiền' }].map(item =>
            <button key={item.id} type="button" aria-pressed={type === item.id} onClick={() => {
              setValue('type', item.id, { shouldDirty: true }); setValue('categoryId', ''); setValue('toAccountId', '');
            }} className={`min-h-11 flex-1 rounded-lg text-sm font-semibold ${type === item.id ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:bg-white/50'}`}>{item.label}</button>)}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-semibold">Số tiền (₫)
            <input autoFocus aria-invalid={!!errors.amount} aria-describedby={errors.amount ? 'amount-error' : undefined} className="app-field text-xl font-bold tabular-nums" type="number" inputMode="numeric" min="1" step="1" placeholder="0"
              {...register('amount', { required: 'Nhập số tiền.', validate: value => (Number.isFinite(Number(value)) && Number(value) > 0) || 'Số tiền phải lớn hơn 0.' })} />
            {errors.amount && <span id="amount-error" className="block text-xs text-red-700">{errors.amount.message}</span>}
          </label>
          <label className="space-y-1.5 text-sm font-semibold">Ngày giao dịch
            <input type="date" className="app-field" {...register('transactionDate', { required: 'Chọn ngày giao dịch.' })} />
            {errors.transactionDate && <span className="block text-xs text-red-700">{errors.transactionDate.message}</span>}
          </label>
        </div>
        {accounts.isLoading ? <LoadingState label="Đang tải tài khoản…" /> : accounts.error ? <ErrorState message="Không tải được tài khoản." onRetry={() => void accounts.refetch()} /> : !accounts.data?.length ?
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Bạn cần có tài khoản trước khi ghi giao dịch. <Link className="font-bold underline" href="/accounts" onClick={requestClose}>Thêm tài khoản</Link></p> : null}
        <label className="block space-y-1.5 text-sm font-semibold">{type === 3 ? 'Tài khoản nguồn' : 'Tài khoản'}
          <Controller name="accountId" control={form.control} rules={{ required: 'Chọn tài khoản.' }} render={({ field }) => <Select  className="app-field"  disabled={mutation.isPending} aria-label="Tài khoản" aria-invalid={!!errors.accountId} name={field.name} ref={field.ref} onBlur={field.onBlur} value={String(field.value ?? '')} onValueChange={field.onChange}>
            <option value="">Chọn tài khoản</option>
            {accounts.data?.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}
          </Select>} />
          {errors.accountId && <span className="block text-xs text-red-700">{errors.accountId.message}</span>}
        </label>
        {type === 3 ? <label className="block space-y-1.5 text-sm font-semibold">Tài khoản đích
          <Controller name="toAccountId" control={form.control} rules={{ validate: value => type !== 3 || (!!value && value !== accountId) || 'Chọn tài khoản đích khác tài khoản nguồn.' }} render={({ field }) => <Select  className="app-field"  disabled={mutation.isPending} aria-label="Tài khoản đích" aria-invalid={!!errors.toAccountId} name={field.name} ref={field.ref} onBlur={field.onBlur} value={String(field.value ?? '')} onValueChange={field.onChange}>
            <option value="">Chọn tài khoản đích</option>
            {accounts.data?.filter(account => account.id !== accountId).map(account => <option key={account.id} value={account.id}>{account.name}</option>)}
          </Select>} />
          {errors.toAccountId && <span className="block text-xs text-red-700">{errors.toAccountId.message}</span>}
        </label> : <label className="block space-y-1.5 text-sm font-semibold">Danh mục
          <Controller name="categoryId" control={form.control} rules={{ validate: value => type === 3 || !!value || 'Chọn danh mục.' }} render={({ field }) => <Select  className="app-field"  disabled={mutation.isPending} aria-label="Danh mục" aria-invalid={!!errors.categoryId} name={field.name} ref={field.ref} onBlur={field.onBlur} value={String(field.value ?? '')} onValueChange={field.onChange}>
            <option value="">{categories.isLoading ? 'Đang tải danh mục…' : 'Chọn danh mục'}</option>
            {categories.data?.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
          </Select>} />
          {errors.categoryId && <span className="block text-xs text-red-700">{errors.categoryId.message}</span>}
        </label>}
        {type !== 3 && categories.error && <ErrorState message="Không tải được danh mục." onRetry={() => void categories.refetch()} />}
        {type !== 3 && categories.data?.length === 0 && <p className="text-sm text-amber-900">Chưa có danh mục. <Link href="/categories" className="underline">Tạo danh mục trước khi lưu</Link>.</p>}
        <label className="block space-y-1.5 text-sm font-semibold">Mô tả
          <input className="app-field" placeholder="Ví dụ: Ăn trưa, nhận lương…" {...register('description', { validate: value => !!value.trim() || 'Nhập mô tả giao dịch.' })} />
          {errors.description && <span className="block text-xs text-red-700">{errors.description.message}</span>}
        </label>
      </fieldset>
      <div className="sticky bottom-0 flex flex-wrap gap-2 border-t border-slate-200 bg-white pt-4">
        <button type="button" disabled={mutation.isPending} onClick={requestClose} className="app-secondary">Đóng</button>
        <button type="submit" disabled={disabled} onClick={() => { saveNext.current = true; }} className="app-secondary flex-1"><Plus className="h-4 w-4" />Lưu và thêm tiếp</button>
        <button type="submit" disabled={disabled} onClick={() => { saveNext.current = false; }} className="app-primary flex-1">{mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Lưu giao dịch</button>
      </div>
    </form>
  </Modal>;
}
