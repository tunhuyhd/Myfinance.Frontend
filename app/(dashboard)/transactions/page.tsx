'use client';

import { Select } from '@/components/ui/Select';

import { PageHeading } from '@/components/ui/PageHeading';

import { useQuery } from '@tanstack/react-query';
import { Transaction, transactionService } from '@/services/transactions.service';
import { accountService } from '@/services/accounts.service';
import { categoryService } from '@/services/categories.service';
import { formatCurrency } from '@/lib/utils';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { LoadingState } from '@/components/ui/QueryState';
import { CreateTransactionModal } from '@/components/transactions/CreateTransactionModal';
import { CancelTransactionDialog } from '@/components/transactions/CancelTransactionDialog';
import { Plus, ArrowDownRight, ArrowUpRight, ArrowRightLeft, Search, Wallet, MoreHorizontal, Undo2, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react';
import { format, isToday, isYesterday } from 'date-fns';
import { vi } from 'date-fns/locale';

const PAGE_SIZE = 20;
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900';
const control = `min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 ${focus}`;

function TransactionActions({ transaction, onCancel }: { transaction: Transaction; onCancel: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function close(event: PointerEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);
  return <div ref={ref} className="relative" onKeyDown={event => {
    if (event.key === 'Escape') { setOpen(false); trigger.current?.focus(); }
    if (event.key === 'Tab') setOpen(false);
  }}>
    <button ref={trigger} type="button" aria-label={`Thao tác cho ${transaction.description}`} aria-expanded={open}
      onClick={() => setOpen(!open)} className={`flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 ${focus}`}>
      <MoreHorizontal className="h-5 w-5" />
    </button>
    {open && <div className="absolute right-0 top-11 z-20 w-48 rounded-xl border border-slate-200 bg-white p-1 shadow-lg shadow-slate-900/10">
      <button autoFocus type="button" onClick={() => { setOpen(false); trigger.current?.focus(); onCancel(); }}
        className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-sm font-semibold text-red-700 hover:bg-red-50 ${focus}`}>
        <Undo2 className="h-4 w-4" />Hủy giao dịch
      </button>
    </div>}
  </div>;
}

export default function TransactionsPage() {
  return <Suspense fallback={<LoadingState />}><TransactionRoute /></Suspense>;
}

function TransactionRoute() {
  const params = useSearchParams();
  return <TransactionsContent key={params.toString()} initial={params} />;
}

function TransactionsContent({ initial }: { initial: { get: (key: string) => string | null } }) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [cancelTransaction, setCancelTransaction] = useState<Transaction | null>(null);
  const [type, setType] = useState<number | undefined>([1, 2, 3].includes(Number(initial.get('type'))) ? Number(initial.get('type')) : undefined);
  const [search, setSearch] = useState(initial.get('search') || '');
  const [accountId, setAccountId] = useState('');
  const [categoryId, setCategoryId] = useState(initial.get('categoryId') || '');
  const [from, setFrom] = useState(initial.get('from') || '');
  const [to, setTo] = useState(initial.get('to') || '');
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(!!initial.get('from') || !!initial.get('to') || !!initial.get('categoryId'));
  const invalidDates = !!from && !!to && from > to;
  const hasFilters = !!search || !!accountId || !!categoryId || !!from || !!to || type !== undefined;
  const filter = { page, pageSize: PAGE_SIZE, type, search: search.trim() || undefined,
    accountId: accountId || undefined, categoryId: categoryId || undefined, from: from || undefined, to: to ? `${to}T23:59:59.9999999` : undefined };
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['transactions', filter], queryFn: () => transactionService.getTransactions(filter), enabled: !invalidDates,
  });
  const accounts = useQuery({ queryKey: ['accounts'], queryFn: accountService.getAccounts });
  const categories = useQuery({ queryKey: ['categories'], queryFn: () => categoryService.getCategories() });
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const visiblePage = Math.min(page, pages);
  if (data && page > pages) setPage(pages);
  const groups = new Map<string, Transaction[]>();
  for (const tx of data?.items ?? []) {
    const key = format(new Date(tx.transactionDate), 'yyyy-MM-dd');
    groups.set(key, [...(groups.get(key) ?? []), tx]);
  }
  function reset() { setSearch(''); setAccountId(''); setCategoryId(''); setFrom(''); setTo(''); setType(undefined); setPage(1); }

  return <div className="space-y-6 pb-8 selection:bg-yellow-200 selection:text-slate-950">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <PageHeading>Lịch sử Giao dịch</PageHeading>
        <p className="mt-1 text-sm text-slate-600">Tra cứu và quản lý các khoản thu chi của bạn.</p>
      </div>
      <button onClick={() => setIsCreateModalOpen(true)} className={`flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-bold text-[var(--on-brand)] hover:bg-indigo-700 ${focus}`}>
        <Plus className="h-4 w-4" />Thêm giao dịch
      </button>
    </header>
    <section aria-label="Tìm kiếm và lọc giao dịch" className="space-y-4">
      <div className="flex gap-2 border-b border-slate-200" aria-label="Loại giao dịch">
        {[{ label: 'Tất cả', value: undefined }, { label: 'Thu tiền', value: 1 }, { label: 'Chi tiền', value: 2 }, { label: 'Chuyển khoản', value: 3 }].map(tab => <button key={tab.label} aria-pressed={type === tab.value} onClick={() => { setType(tab.value); setPage(1); }}
          className={`min-h-11 flex-1 whitespace-nowrap border-b-2 px-1 text-sm sm:flex-none sm:px-5 ${focus} ${type === tab.value ? 'border-slate-900 font-bold text-slate-900' : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'}`}>{tab.label}</button>)}
      </div>
      <div className="flex gap-3">
        <div className="relative min-w-0 flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-500" />
          <input aria-label="Tìm nội dung giao dịch" placeholder="Tìm nội dung giao dịch…" value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} className={`${control} pl-10`} />
        </div>
        <button onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters} aria-controls="transaction-filters"
          className={`flex min-h-11 shrink-0 items-center gap-2 rounded-xl border px-3 text-sm font-semibold ${focus} ${showFilters || accountId || categoryId || from || to ? 'border-slate-900 bg-indigo-600 text-[var(--on-brand)]' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'}`}>
          <SlidersHorizontal className="h-4 w-4" />Bộ lọc
          {!![accountId, categoryId, from, to].filter(Boolean).length && <span>({[accountId, categoryId, from, to].filter(Boolean).length})</span>}
        </button>
      </div>
      <div id="transaction-filters" hidden={!showFilters}>
        <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="min-w-0 space-y-1.5 text-xs font-semibold text-slate-600">Tài khoản
            <Select aria-label="Tài khoản" value={accountId} onValueChange={value => { setAccountId(value); setPage(1); }} className={control}>
              <option value="">Tất cả tài khoản</option>
              {accounts.data?.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}
            </Select>
          </label>
          <label className="min-w-0 space-y-1.5 text-xs font-semibold text-slate-600">Danh mục
            <Select aria-label="Danh mục" value={categoryId} onValueChange={value => { setCategoryId(value); setPage(1); }} className={control}>
              <option value="">Tất cả danh mục</option>
              {categories.data?.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
              {categoryId && !categories.data?.some(category => category.id === categoryId) && <option value={categoryId}>Danh mục đã chọn</option>}
            </Select>
          </label>
          <label className="min-w-0 space-y-1.5 text-xs font-semibold text-slate-600">Từ ngày
            <input type="date" value={from} max={to || undefined} onChange={event => { setFrom(event.target.value); setPage(1); }} className={control} />
          </label>
          <label className="min-w-0 space-y-1.5 text-xs font-semibold text-slate-600">Đến ngày
            <input type="date" value={to} min={from || undefined} onChange={event => { setTo(event.target.value); setPage(1); }} className={control} />
          </label>
          {accounts.error && <p className="text-xs text-red-700 sm:col-span-3">Không tải được tài khoản. <button type="button" onClick={() => void accounts.refetch()} className="underline">Thử lại</button></p>}
        </div>
      </div>
    </section>
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
      <p role="status" aria-live="polite">{invalidDates ? 'Vui lòng kiểm tra khoảng ngày.' : isFetching ? 'Đang tải giao dịch…' : `${total} giao dịch${hasFilters ? ' phù hợp' : ''}`}</p>
      {hasFilters && <button onClick={reset} className={`min-h-11 rounded-lg px-2 font-semibold text-slate-900 underline underline-offset-4 ${focus}`}>Xóa bộ lọc</button>}
    </div>
    {invalidDates ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.</p>
      : isLoading ? <div className="space-y-3" aria-label="Đang tải">{[1, 2, 3].map(i => <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-100 motion-reduce:animate-none" />)}</div>
      : error ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">Không thể tải giao dịch. <button onClick={() => void refetch()} className={`min-h-11 px-2 font-bold underline ${focus}`}>Thử lại</button></div>
      : !data?.items.length ? <div className="rounded-2xl border border-dashed border-slate-300 py-14 text-center">
        <Wallet className="mx-auto mb-3 h-8 w-8 text-slate-400" />
        <h2 className="font-bold text-slate-900">{hasFilters ? 'Không tìm thấy giao dịch phù hợp' : 'Chưa có giao dịch nào'}</h2>
        <p className="mt-2 text-sm text-slate-600">{hasFilters ? 'Thử nội dung khác hoặc mở rộng khoảng ngày.' : 'Thêm giao dịch đầu tiên để bắt đầu theo dõi thu chi.'}</p>
        <button onClick={hasFilters ? reset : () => setIsCreateModalOpen(true)} className={`mt-4 min-h-11 rounded-xl bg-indigo-600 px-4 text-sm font-bold text-[var(--on-brand)] ${focus}`}>{hasFilters ? 'Xóa bộ lọc' : 'Thêm giao dịch'}</button>
      </div>
      : <div className="space-y-6">
        <p className="text-xs text-slate-500">Tổng theo ngày chỉ tính các giao dịch trên trang này; chuyển khoản không tính vào thu chi.</p>
        {Array.from(groups).map(([date, transactions]) => {
          const day = new Date(`${date}T12:00:00`);
          const income = transactions.filter(tx => tx.type === 1).reduce((sum, tx) => sum + tx.amount, 0);
          const expense = transactions.filter(tx => tx.type === 2).reduce((sum, tx) => sum + tx.amount, 0);
          return <section key={date} aria-label={`Giao dịch ngày ${format(day, 'dd/MM/yyyy')}`}>
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-1">
              <h2 className="text-sm font-bold text-slate-900">{isToday(day) ? 'Hôm nay' : isYesterday(day) ? 'Hôm qua' : format(day, 'EEEE, dd/MM/yyyy', { locale: vi })}</h2>
              <div className="flex flex-wrap gap-3 text-xs tabular-nums text-slate-600">
                {income > 0 && <span>Thu <span className="font-semibold text-emerald-700">+{formatCurrency(income)}</span></span>}
                {expense > 0 && <span>Chi <span className="font-semibold text-slate-900">−{formatCurrency(expense)}</span></span>}
              </div>
            </div>
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
              {transactions.map(tx => <article key={tx.id} className="grid grid-cols-[2.5rem_minmax(0,1fr)_2.75rem] items-center gap-x-3 px-3 py-3 sm:grid-cols-[2.5rem_minmax(0,1fr)_auto_2.75rem] sm:px-5 sm:py-4">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tx.type === 1 ? 'bg-emerald-50 text-emerald-700' : tx.type === 3 ? 'bg-blue-50 text-blue-700' : 'bg-orange-50 text-orange-700'}`}>
                  {tx.type === 1 ? <ArrowUpRight className="h-5 w-5" /> : tx.type === 3 ? <ArrowRightLeft className="h-5 w-5" /> : <ArrowDownRight className="h-5 w-5" />}
                </div>
                <div className="min-w-0">
                  <h3 className="break-words text-sm font-semibold text-slate-900">{tx.description}</h3>
                  <p className="mt-1 break-words text-xs leading-5 text-slate-600">{tx.accountName}{tx.type === 3 ? ` → ${tx.toAccountName}` : tx.categoryName ? ` · ${tx.categoryName}` : ''}</p>
                </div>
                <div className="col-start-2 row-start-2 mt-1 sm:col-start-3 sm:row-start-1 sm:mt-0 sm:pl-6 sm:text-right">
                  <p className={`whitespace-nowrap text-base font-bold tabular-nums ${tx.type === 1 ? 'text-emerald-700' : 'text-slate-900'}`}>{tx.type === 1 ? '+' : tx.type === 2 ? '−' : ''}{formatCurrency(tx.amount)}</p>
                  <span className="sr-only">{tx.type === 1 ? 'Thu tiền' : tx.type === 2 ? 'Chi tiền' : 'Chuyển khoản'}</span>
                </div>
                <div className="col-start-3 row-start-1 sm:col-start-4"><TransactionActions transaction={tx} onCancel={() => setCancelTransaction(tx)} /></div>
              </article>)}
            </div>
          </section>;
        })}
        <nav aria-label="Phân trang giao dịch" className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-sm">
          <p className="text-slate-600 tabular-nums">{(visiblePage - 1) * PAGE_SIZE + 1}–{Math.min(visiblePage * PAGE_SIZE, total)} / {total} giao dịch</p>
          <div className="flex items-center gap-2">
            <button aria-label="Trang trước" disabled={visiblePage === 1 || isFetching} onClick={() => setPage(visiblePage - 1)} className={`flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white disabled:opacity-40 ${focus}`}><ChevronLeft className="h-4 w-4" /></button>
            <span className="px-2 tabular-nums">{visiblePage} / {pages}</span>
            <button aria-label="Trang sau" disabled={visiblePage === pages || isFetching} onClick={() => setPage(visiblePage + 1)} className={`flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white disabled:opacity-40 ${focus}`}><ChevronRight className="h-4 w-4" /></button>
          </div>
        </nav>
      </div>}
    {cancelTransaction && <CancelTransactionDialog transaction={cancelTransaction} onClose={() => setCancelTransaction(null)} />}
    <CreateTransactionModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} />
  </div>;
}
