import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import Link from 'next/link';
import { Compass } from 'lucide-react';

export default function NotFound() {
  return <main className="relative flex min-h-dvh items-center justify-center bg-[var(--palette-f7f8f2)] p-6 text-center"><div className="absolute right-4 top-4"><ThemeSwitcher /></div><div className="max-w-md"><span className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl tone-purple"><Compass className="h-10 w-10" strokeWidth={1.5} /></span><p className="text-sm font-bold text-[var(--palette-556d42)]">404</p><h1 className="mt-3 text-3xl font-bold tracking-tight">Trang này chưa có ở đây</h1><p className="mt-4 text-sm leading-6 text-slate-600">Đường dẫn có thể đã thay đổi. Về Tổng quan để tiếp tục quản lý tài chính của bạn.</p><Link href="/" className="app-primary mt-6">Về Tổng quan</Link></div></main>;
}
