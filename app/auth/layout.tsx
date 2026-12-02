import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import Link from 'next/link';
import { ArrowUpRight, PieChart, Sprout } from 'lucide-react';
import { BrandMark } from '@/components/ui/BrandMark';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <div className="auth-page relative flex min-h-dvh items-center justify-center px-4 pb-4 pt-20 sm:p-8 lg:p-12">
    <div className="absolute right-4 top-4"><ThemeSwitcher /></div>
    <div className="grid w-full max-w-5xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
      <section className="px-2 lg:px-4">
        <Link href="/auth/login" className="inline-flex items-center gap-3"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--palette-e2ed8d)] text-[#53662b]"><BrandMark /></span><span className="brand-wordmark text-2xl text-[var(--palette-243c30)]">My<span className="text-[var(--palette-245c45)]">Finance</span></span></Link>
        <h1 className="mt-7 max-w-md text-3xl font-bold leading-tight tracking-tight text-[var(--palette-243c30)] sm:text-4xl lg:text-[2.65rem]">Tài chính gọn gàng.<br /><span className="text-[var(--palette-245c45)]">Mỗi ngày nhẹ nhàng.</span></h1>
        <p className="mt-5 max-w-sm text-base leading-7 text-[var(--palette-667068)]">Ghi lại thu chi, chăm chút ngân sách và từng bước đến gần mục tiêu của bạn.</p>
        <div className="mt-8 hidden gap-3 lg:flex">
          {[{ icon: ArrowUpRight, label: 'Thu chi', tone: 'teal' }, { icon: PieChart, label: 'Ngân sách', tone: 'orange' }, { icon: Sprout, label: 'Mục tiêu', tone: 'purple' }].map(item => <div key={item.label} className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold tone-${item.tone}`}><item.icon className="h-5 w-5" />{item.label}</div>)}
        </div>
      </section>
      <main className="min-w-0">{children}</main>
    </div>
  </div>;
}
