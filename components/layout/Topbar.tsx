'use client';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';

import { useAuthStore } from '@/store/auth.store';
import { Search, LogOut, User, Menu, X, LayoutDashboard, Wallet, ArrowRightLeft, Tags, PieChart, Target, LineChart, Plus } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';
import { API_BASE_URL } from '@/services/api';
import { Modal } from '@/components/ui/Modal';
import { CreateTransactionModal } from '@/components/transactions/CreateTransactionModal';

const navigation = [
  { name: 'Tổng quan', href: '/', icon: LayoutDashboard },
  { name: 'Tài khoản', href: '/accounts', icon: Wallet },
  { name: 'Giao dịch', href: '/transactions', icon: ArrowRightLeft },
  { name: 'Danh mục', href: '/categories', icon: Tags },
  { name: 'Ngân sách', href: '/budgets', icon: PieChart },
  { name: 'Tiết kiệm', href: '/savings', icon: Target },
  { name: 'Báo cáo', href: '/reports', icon: LineChart },
];

export function Topbar() {
  const user = useAuthStore(state => state.user);
  const logout = useAuthStore(state => state.logout);
  const router = useRouter();
  const pathname = usePathname();
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [search, setSearch] = useState('');
  function signOut() { logout(); router.push('/auth/login'); }
  return <>
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[var(--palette-e3e8de)] bg-white px-4 md:px-8">
      <button aria-label="Mở điều hướng" onClick={() => setShowMobileMenu(true)} className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-slate-100 md:hidden"><Menu className="h-5 w-5" /></button>
      <Link href="/" className="font-bold text-[var(--palette-245c45)] md:hidden">MyFinance</Link>
      <form className="hidden w-full max-w-md items-center gap-2 md:flex" role="search" onSubmit={event => {
        event.preventDefault(); router.push(`/transactions?search=${encodeURIComponent(search.trim())}`);
      }}>
        <Search className="h-4 w-4 shrink-0 text-slate-500" />
        <input aria-label="Tìm giao dịch trên toàn ứng dụng" placeholder="Tìm giao dịch…" value={search} onChange={event => setSearch(event.target.value)} className="min-h-11 min-w-0 flex-1 rounded-lg bg-[var(--palette-f4f6ee)] px-3 text-sm" />
        <button type="submit" className="min-h-11 rounded-lg px-3 text-sm font-semibold hover:bg-slate-100">Tìm</button>
      </form>
      <div className="flex shrink-0 items-center gap-2"><ThemeSwitcher />
        <Link href="/profile" aria-label="Hồ sơ cá nhân" className="flex min-h-11 items-center gap-2 rounded-xl px-2 hover:bg-slate-100">
          <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[var(--palette-eaf1e8)] text-sm font-bold text-[var(--palette-245c45)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {user?.avatarUrl ? <img src={`${API_BASE_URL}${user.avatarUrl}`} alt="" className="h-full w-full object-cover" /> : user?.fullName?.charAt(0).toUpperCase() || <User className="h-4 w-4" />}
          </span>
          <span className="hidden max-w-40 truncate text-sm font-semibold lg:block">{user?.fullName || 'Hồ sơ cá nhân'}</span>
        </Link>
        <button aria-label="Đăng xuất" onClick={signOut} className="hidden h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 md:flex"><LogOut className="h-4 w-4" /></button>
      </div>
    </header>

    {showMobileMenu && <Modal title="Điều hướng ứng dụng" onClose={() => setShowMobileMenu(false)}>
      <div className="p-4">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">MyFinance</h2><button aria-label="Đóng điều hướng" onClick={() => setShowMobileMenu(false)} className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-slate-100"><X className="h-5 w-5" /></button></div>
        <nav aria-label="Tất cả màn hình" className="space-y-1">{navigation.map(item => <Link key={item.href} href={item.href} onClick={() => setShowMobileMenu(false)} aria-current={pathname === item.href ? 'page' : undefined}
          className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm ${pathname === item.href ? 'bg-[var(--palette-eaf1e8)] font-bold text-[var(--palette-245c45)]' : 'hover:bg-slate-100'}`}><item.icon className="h-5 w-5" />{item.name}</Link>)}</nav>
        {user?.isAdmin && <Link href="/admin/users" onClick={() => setShowMobileMenu(false)} className="mt-3 block py-3 text-sm font-semibold">Quản trị người dùng</Link>}
        <button onClick={signOut} className="mt-4 flex min-h-11 w-full items-center gap-3 rounded-xl border-t border-[var(--palette-e3e8de)] px-3 text-sm text-red-700"><LogOut className="h-4 w-4" />Đăng xuất</button>
      </div>
    </Modal>}

  </>;
}

export function MobileNavigation() {
  const pathname = usePathname();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  return <>
    <nav aria-label="Điều hướng nhanh" className="flex shrink-0 items-center justify-around border-t border-[var(--palette-e3e8de)] bg-white px-2 pb-[env(safe-area-inset-bottom)] md:hidden">
      {navigation.filter(item => ['/', '/transactions', '/budgets'].includes(item.href)).map(item => <Link key={item.href} href={item.href} aria-current={pathname === item.href ? 'page' : undefined}
        className={`flex min-h-16 min-w-16 flex-col items-center justify-center gap-1 rounded-xl px-2 text-[11px] ${pathname === item.href ? 'bg-[var(--palette-eaf1e8)] font-bold text-[var(--palette-245c45)]' : 'text-slate-500'}`}>
        <item.icon className="h-5 w-5" />{item.name}
      </Link>)}
      <button aria-label="Thêm giao dịch nhanh" onClick={() => setIsCreateOpen(true)} className="flex min-h-16 flex-col items-center justify-center gap-1 px-3 text-[11px] font-bold text-slate-900"><span className="rounded-lg bg-[var(--palette-e2ed8d)] p-1"><Plus className="h-5 w-5" /></span>Thêm</button>
    </nav>
    <CreateTransactionModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} />
  </>;
}
