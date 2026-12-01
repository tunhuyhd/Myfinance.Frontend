'use client';

import { useQuery } from '@tanstack/react-query';
import { accountService, Account } from '@/services/accounts.service';
import { transactionService } from '@/services/transactions.service';
import { Wallet, Plus, MoreHorizontal, AlertCircle, CreditCard, Landmark, Banknote, Smartphone, TrendingUp, BarChart3, ArrowUpRight, ArrowDownRight, ArrowRightLeft, Calendar, X } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useState, useRef, useEffect } from 'react';
import { CreateAccountModal } from '@/components/accounts/CreateAccountModal';
import { EditAccountModal } from '@/components/accounts/EditAccountModal';
import { DeleteAccountDialog } from '@/components/accounts/DeleteAccountDialog';
import { Pencil, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { Modal } from '@/components/ui/Modal';
import { ErrorState } from '@/components/ui/QueryState';
import { vi } from 'date-fns/locale';

export default function AccountsPage() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [deletingAccount, setDeletingAccount] = useState<Account | null>(null);
  const [statsAccount, setStatsAccount] = useState<Account | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState<string | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const { data: accounts, isLoading, error, refetch } = useQuery({
    queryKey: ['accounts'],
    queryFn: accountService.getAccounts,
  });

  const {
    data: transactionData,
    isLoading: isStatsLoading,
    error: statsError,
  } = useQuery({
    queryKey: ['account-transactions', statsAccount?.id],
    queryFn: () => transactionService.getTransactions({ page: 1, pageSize: 200, accountId: statsAccount!.id }),
    enabled: !!statsAccount,
  });

  const getAccountIcon = (type: Account['accountType']) => {
    if (type == null) return <Wallet className="w-6 h-6" />;
    const strType = String(type).toLowerCase();
    switch (strType) {
      case '1': return <Wallet className="w-6 h-6" />; // Checking/Bank
      case '2': return <Landmark className="w-6 h-6" />; // Savings
      case '3': return <Banknote className="w-6 h-6" />; // Cash
      case '4': return <CreditCard className="w-6 h-6" />; // CreditCard
      case '5': return <TrendingUp className="w-6 h-6" />; // Investment
      case '6': return <Smartphone className="w-6 h-6" />; // EWallet
      default: return <Wallet className="w-6 h-6" />;
    }
  };

  const totalBalance = accounts?.reduce((acc, curr) => acc + curr.balance, 0) || 0;
  const accountTransactions = transactionData?.items || [];
  const accountStats = accountTransactions.reduce(
    (stats, tx) => {
      if (tx.type === 1) stats.income += tx.amount;
      if (tx.type === 2) stats.expense += tx.amount;
      if (tx.type === 3) stats.transfer += tx.amount;
      return stats;
    },
    { income: 0, expense: 0, transfer: 0 }
  );

  const openAccountStats = (account: Account) => {
    setStatsAccount(account);
    setDropdownOpen(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Quản lý Tài khoản</h1>
          <p className="text-sm font-medium text-slate-500 mt-1">Danh sách các ví và tài khoản ngân hàng của bạn</p>
        </div>
        <button 
          onClick={() => setIsCreateModalOpen(true)}
          className="bg-slate-900 text-yellow-500 px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-slate-800 shadow-md shadow-slate-900/10 transition-all flex items-center gap-2 border border-slate-700 hover:scale-105 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm tài khoản</span>
        </button>
      </div>

      {/* Overview Card */}
      <div className="bg-gradient-to-r from-slate-100 to-white rounded-2xl p-7 shadow-sm border border-slate-200 flex items-center justify-between relative overflow-hidden group">
        <div className="absolute right-0 top-0 w-48 h-48 bg-yellow-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 group-hover:scale-150 transition-transform duration-700"></div>
        <div className="relative z-10">
          <p className="text-sm font-bold text-slate-500 mb-1">Tổng tài sản</p>
          <h2 className="text-3xl font-bold text-slate-900 tracking-tight">{isLoading || error ? '—' : formatCurrency(totalBalance)}</h2>
        </div>
        <div className="relative z-10 w-14 h-14 rounded-2xl bg-slate-900 text-yellow-500 flex items-center justify-center shadow-lg shadow-slate-900/10">
          <Landmark className="w-7 h-7" />
        </div>
      </div>

      {/* State Handlers */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-40 rounded-2xl bg-gray-100 animate-pulse border border-gray-50"></div>
          ))}
        </div>
      )}

      {error && <ErrorState message="Không tải được danh sách tài khoản." onRetry={() => void refetch()} />}

      {/* Account List */}
      {!isLoading && !error && accounts?.length === 0 && (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-300 mb-5 shadow-inner">
            <Wallet className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2 tracking-tight">Chưa có tài khoản nào</h3>
          <p className="text-sm font-medium text-slate-500 mb-8 max-w-sm mx-auto">Hãy tạo tài khoản đầu tiên để bắt đầu ghi chép các giao dịch của bạn.</p>
          <button 
            onClick={() => setIsCreateModalOpen(true)}
            className="text-slate-900 font-bold text-sm bg-yellow-500 hover:bg-yellow-400 px-6 py-3 rounded-xl shadow-sm transition-all hover:scale-105 active:scale-95"
          >
            Tạo tài khoản ngay
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" ref={dropdownRef}>
        {accounts?.map((account) => (
          <div 
            key={account.id} 
            className={`rounded-2xl p-7 shadow-lg relative group overflow-visible transition-all hover:shadow-xl hover:-translate-y-1 ${
              dropdownOpen === account.id ? 'z-40' : 'z-0'
            }`}
            style={{ 
              background: account.color ? `linear-gradient(135deg, ${account.color}e6, ${account.color}b3)` : 'linear-gradient(135deg, #0f172a, #1e293b)' 
            }}
          >
            {/* Background pattern mimicking credit card */}
            <div className="pointer-events-none absolute -right-6 -top-6 w-32 h-32 border-4 border-white/10 rounded-full"></div>
            <div className="pointer-events-none absolute right-12 -top-12 w-24 h-24 border-4 border-white/10 rounded-full"></div>
            
            {account.isDefault && (
              <div className="absolute top-0 right-0 bg-yellow-500 text-slate-900 text-[10px] font-bold px-3 py-1 rounded-bl-xl rounded-tr-3xl shadow-sm">
                MẶC ĐỊNH
              </div>
            )}
            
            <div className="flex justify-between items-start mb-8 relative z-30">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white bg-white/20 backdrop-blur-md shadow-inner border border-white/20">
                {getAccountIcon(account.accountType)}
              </div>
              <div className="relative z-50">
                <button 
                  onClick={() => setDropdownOpen(dropdownOpen === account.id ? null : account.id)}
                  className="text-white/80 hover:text-white p-2 rounded-xl hover:bg-white/20 backdrop-blur-md transition-colors"
                >
                  <MoreHorizontal className="w-6 h-6" />
                </button>
                
                {dropdownOpen === account.id && (
                  <div
                    className="absolute right-0 mt-2 w-40 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 z-50 animate-in fade-in zoom-in-95"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <button 
                      onClick={() => {
                        setEditingAccount(account);
                        setDropdownOpen(null);
                      }}
                      className="w-full px-4 py-2.5 text-sm font-medium text-left text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
                    >
                      <Pencil className="w-4 h-4 text-slate-400" />
                      Sửa ví
                    </button>
                    <button 
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        openAccountStats(account);
                      }}
                      className="w-full px-4 py-2.5 text-sm font-medium text-left text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
                    >
                      <BarChart3 className="w-4 h-4 text-slate-400" />
                      Thống kê
                    </button>
                    <button 
                      onClick={() => {
                        setDeletingAccount(account);
                        setDropdownOpen(null);
                      }}
                      className="w-full px-4 py-2.5 text-sm font-medium text-left text-red-600 hover:bg-red-50 flex items-center gap-3 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      Xóa ví
                    </button>
                  </div>
                )}
              </div>
            </div>
            
            <div className="relative z-0">
              <p className="text-sm font-medium text-white/80 mb-1 tracking-wide">{account.name}</p>
              <h3 className="text-3xl font-bold text-white tracking-tight">{formatCurrency(account.balance, account.currency)}</h3>
            </div>
          </div>
        ))}
      </div>

      <CreateAccountModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} />
      
      <EditAccountModal 
        isOpen={!!editingAccount} 
        onClose={() => setEditingAccount(null)} 
        account={editingAccount} 
      />
      
      <DeleteAccountDialog 
        isOpen={!!deletingAccount} 
        onClose={() => setDeletingAccount(null)} 
        account={deletingAccount} 
      />

      {statsAccount && (
        <Modal title={statsAccount.name} onClose={() => setStatsAccount(null)} wide>
          <div className="max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 p-6">
              <div>
                <p className="text-sm font-bold text-slate-500">Lịch sử giao dịch</p>
                <h2 className="mt-1 text-2xl font-bold text-slate-900">{statsAccount.name}</h2>
              </div>
              <button
                onClick={() => setStatsAccount(null)}
                className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                aria-label="Đóng thống kê"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[calc(90vh-96px)] overflow-y-auto p-6">
              <p className="mb-4 text-xs text-slate-600">Thống kê thu/chi chỉ tính tối đa 200 giao dịch gần nhất của tài khoản.</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-bold uppercase text-slate-500">Số dư hiện tại</p>
                  <p className="mt-2 text-xl font-bold text-slate-900">{formatCurrency(statsAccount.balance, statsAccount.currency)}</p>
                </div>
                <div className="rounded-2xl border border-green-100 bg-green-50 p-4">
                  <p className="text-xs font-bold uppercase text-green-700">Tổng thu</p>
                  <p className="mt-2 text-xl font-bold text-green-700">{isStatsLoading || statsError ? '—' : formatCurrency(accountStats.income)}</p>
                </div>
                <div className="rounded-2xl border border-red-100 bg-red-50 p-4">
                  <p className="text-xs font-bold uppercase text-red-700">Tổng chi</p>
                  <p className="mt-2 text-xl font-bold text-red-700">{isStatsLoading || statsError ? '—' : formatCurrency(accountStats.expense)}</p>
                </div>
                <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
                  <p className="text-xs font-bold uppercase text-blue-700">Chuyển khoản</p>
                  <p className="mt-2 text-xl font-bold text-blue-700">{isStatsLoading || statsError ? '—' : formatCurrency(accountStats.transfer)}</p>
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <h3 className="font-bold text-slate-900">Giao dịch gần đây</h3>
                  <span className="text-sm font-medium text-slate-500">{transactionData?.total || 0} giao dá»‹ch</span>
                </div>

                {isStatsLoading && (
                  <div className="space-y-3 p-5">
                    {[1, 2, 3].map((item) => (
                      <div key={item} className="h-16 animate-pulse rounded-2xl bg-slate-100" />
                    ))}
                  </div>
                )}

                {statsError && (
                  <div className="m-5 flex items-center gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-red-600">
                    <AlertCircle className="h-5 w-5" />
                    <p className="text-sm font-medium">Không thể tải lịch sử giao dịch của tài khoản này.</p>
                  </div>
                )}

                {!isStatsLoading && !statsError && accountTransactions.length === 0 && (
                  <div className="p-10 text-center">
                    <Wallet className="mx-auto h-10 w-10 text-slate-300" />
                    <p className="mt-3 font-bold text-slate-900">Chưa có giao dịch</p>
                    <p className="mt-1 text-sm font-medium text-slate-500">Tài khoản này chưa phát sinh giao dịch nào.</p>
                  </div>
                )}

                {!isStatsLoading && !statsError && accountTransactions.length > 0 && (
                  <div className="divide-y divide-slate-100">
                    {accountTransactions.map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between gap-4 p-4">
                        <div className="flex min-w-0 items-center gap-4">
                          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                            tx.type === 1 ? 'bg-green-50 text-green-600' :
                            tx.type === 3 ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {tx.type === 1 ? <ArrowUpRight className="h-5 w-5" /> :
                              tx.type === 3 ? <ArrowRightLeft className="h-5 w-5" /> : <ArrowDownRight className="h-5 w-5" />}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-slate-900">{tx.description}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                {format(new Date(tx.transactionDate), 'dd/MM/yyyy', { locale: vi })}
                              </span>
                              {tx.categoryName && <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">{tx.categoryName}</span>}
                            </div>
                          </div>
                        </div>
                        <p className={`shrink-0 text-right font-bold ${
                          tx.type === 1 ? 'text-green-600' : tx.type === 3 ? 'text-blue-600' : 'text-slate-900'
                        }`}>
                          {tx.type === 1 ? '+' : tx.type === 2 ? '-' : ''}{formatCurrency(tx.amount)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
