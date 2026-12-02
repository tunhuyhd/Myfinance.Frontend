'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Wallet, ArrowRightLeft, Tags, PieChart, Sprout, ChartNoAxesCombined, UsersRound, ArrowUpRight } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { BrandMark } from '@/components/ui/BrandMark';

const navigation = [
  { name: 'Tổng quan', href: '/', icon: LayoutDashboard, tone: 'blue' },
  { name: 'Tài khoản', href: '/accounts', icon: Wallet, tone: 'blue' },
  { name: 'Giao dịch', href: '/transactions', icon: ArrowRightLeft, tone: 'teal' },
  { name: 'Danh mục', href: '/categories', icon: Tags, tone: 'pink' },
  { name: 'Ngân sách', href: '/budgets', icon: PieChart, tone: 'orange' },
  { name: 'Tiết kiệm', href: '/savings', icon: Sprout, tone: 'purple' },
  { name: 'Báo cáo', href: '/reports', icon: ChartNoAxesCombined, tone: 'teal' },
];

export function Sidebar() {
  const pathname = usePathname();
  const user = useAuthStore(state => state.user);
  return <aside className="z-10 hidden h-full w-60 shrink-0 flex-col border-r border-[var(--palette-e3e8de)] bg-white md:flex xl:w-64">
    <Link href="/" className="flex h-24 shrink-0 items-center gap-3 px-6">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--palette-e2ed8d)] text-[#53662b]"><BrandMark /></span>
      <span className="brand-wordmark text-xl text-[var(--palette-243c30)]">My<span className="text-[var(--palette-245c45)]">Finance</span></span>
    </Link>
    <nav aria-label="Điều hướng chính" className="flex-1 space-y-2 overflow-y-auto px-4 py-3">
      {navigation.map(item => {
        const active = pathname === item.href;
        return <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined} className={`group flex min-h-13 items-center gap-3 rounded-2xl px-3 text-sm transition-colors ${active ? 'bg-[var(--palette-eaf1e8)] font-bold text-[var(--palette-245c45)]' : 'font-medium text-[var(--palette-667068)] hover:bg-[var(--palette-f0f3ec)] hover:text-[var(--palette-243c30)]'}`}>
          <span className={`flex h-9 w-9 items-center justify-center rounded-xl tone-${item.tone}`}><item.icon className="h-[19px] w-[19px]" strokeWidth={1.8} /></span>
          {item.name}{active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[var(--palette-245c45)]" />}
        </Link>;
      })}
      {user?.isAdmin && <Link href="/admin/users" aria-current={pathname === '/admin/users' ? 'page' : undefined} className={`flex min-h-13 items-center gap-3 rounded-2xl px-3 text-sm ${pathname === '/admin/users' ? 'bg-[var(--palette-eaf1e8)] font-bold text-[var(--palette-245c45)]' : 'text-[var(--palette-667068)]'}`}><span className="flex h-9 w-9 items-center justify-center rounded-xl tone-blue"><UsersRound className="h-5 w-5" /></span>Người dùng</Link>}
    </nav>
    <div className="m-5 rounded-2xl bg-[var(--palette-f0eee5)] p-4 text-[var(--palette-556d42)]">
      <Sprout className="mb-3 h-7 w-7" strokeWidth={1.6} />
      <p className="text-sm font-bold">Từng bước, gần mục tiêu hơn.</p>
      <Link href="/savings" className="mt-3 flex min-h-9 items-center gap-1 text-xs font-semibold underline underline-offset-4">Xem mục tiêu tiết kiệm <ArrowUpRight className="h-3.5 w-3.5" /></Link>
    </div>
  </aside>;
}
