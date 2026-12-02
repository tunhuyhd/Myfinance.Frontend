'use client';

import { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Wallet, ArrowRightLeft, Tags, PieChart, Sprout, ChartNoAxesCombined, UserRound, UsersRound } from 'lucide-react';

const sections = {
  '/': { icon: LayoutDashboard, tone: 'blue' },
  '/accounts': { icon: Wallet, tone: 'blue' },
  '/transactions': { icon: ArrowRightLeft, tone: 'teal' },
  '/categories': { icon: Tags, tone: 'pink' },
  '/budgets': { icon: PieChart, tone: 'orange' },
  '/savings': { icon: Sprout, tone: 'purple' },
  '/reports': { icon: ChartNoAxesCombined, tone: 'teal' },
  '/profile': { icon: UserRound, tone: 'purple' },
  '/admin/users': { icon: UsersRound, tone: 'blue' },
};

export function PageHeading({ children }: { children: ReactNode }) {
  const section = sections[usePathname() as keyof typeof sections] ?? sections['/'];
  const Icon = section.icon;
  return <div className="page-heading">
    <span className={`page-heading-icon tone-${section.tone}`}><Icon aria-hidden="true" className="h-6 w-6" strokeWidth={1.8} /></span>
    <h1>{children}</h1>
  </div>;
}
