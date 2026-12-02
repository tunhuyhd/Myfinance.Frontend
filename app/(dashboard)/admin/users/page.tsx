'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@/services/admin.service';
import { UserProfile } from '@/services/auth.service';
import { Trash2, ShieldCheck, UserRound, UsersRound, AlertTriangle } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { PageHeading } from '@/components/ui/PageHeading';
import { MetricCard } from '@/components/ui/MetricCard';
import { Modal } from '@/components/ui/Modal';
import { ErrorState, LoadingState } from '@/components/ui/QueryState';
import { errorMessage } from '@/lib/error-message';
import { API_BASE_URL } from '@/services/api';

export default function AdminUsersPage() {
  const currentUser = useAuthStore(state => state.user);
  const [deleting, setDeleting] = useState<UserProfile | null>(null);
  const client = useQueryClient();
  const query = useQuery({ queryKey: ['admin-users'], queryFn: adminService.getUsers, enabled: currentUser?.isAdmin === true });
  const mutation = useMutation({ mutationFn: (id: string) => adminService.deleteUser(id), onSuccess: () => { void client.invalidateQueries({ queryKey: ['admin-users'] }); setDeleting(null); } });
  if (!currentUser?.isAdmin) return <div className="app-panel"><h1 className="font-bold">Bạn không có quyền truy cập</h1><p className="mt-2 text-sm text-slate-600">Trang này dành cho quản trị viên.</p></div>;
  const users = query.data ?? [];
  return <div className="space-y-6">
    <header><PageHeading>Quản lý Người dùng</PageHeading><p className="mt-2 text-sm text-slate-600">Quản lý tài khoản và vai trò trong hệ thống.</p></header>
    {query.isLoading ? <LoadingState /> : query.error ? <ErrorState onRetry={() => void query.refetch()} /> : <>
      <section className="grid gap-3 sm:grid-cols-3" aria-label="Tổng hợp người dùng"><MetricCard label="Tổng người dùng" value={users.length} tone="blue" icon={UsersRound} /><MetricCard label="Quản trị viên" value={users.filter(user => user.isAdmin).length} tone="purple" icon={ShieldCheck} /><MetricCard label="Thành viên" value={users.filter(user => !user.isAdmin).length} tone="mint" icon={UserRound} /></section>
      <section className="app-panel overflow-hidden"><h2 className="mb-5 font-bold">Danh sách thành viên</h2><div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead className="border-b border-[var(--palette-e3e8de)] bg-[var(--palette-f4f6ee)] text-xs text-[var(--palette-667068)]"><tr><th scope="col" className="p-4">Người dùng</th><th scope="col" className="p-4">Tên đăng nhập</th><th scope="col" className="p-4">Vai trò</th><th scope="col" className="p-4 text-right">Hành động</th></tr></thead><tbody className="divide-y divide-[var(--palette-edf0f8)]">{users.map(user => <tr key={user.id} className="hover:bg-[var(--palette-fafbff)]">
        <td className="p-4"><div className="flex items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl tone-blue">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {user.avatarUrl ? <img src={`${API_BASE_URL}${user.avatarUrl}`} alt="" className="h-full w-full object-cover" /> : <UserRound className="h-5 w-5" />}</span><span><strong className="block">{user.fullName}</strong><span className="mt-1 block text-xs text-slate-600">{user.email}</span></span></div></td>
        <td className="p-4 text-slate-600">{user.username}</td><td className="p-4"><span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${user.isAdmin ? 'tone-purple' : 'tone-teal'}`}>{user.isAdmin && <ShieldCheck className="h-3.5 w-3.5" />}{user.isAdmin ? 'Quản trị viên' : 'Thành viên'}</span></td><td className="p-4 text-right">{currentUser.id !== user.id && <button aria-label={`Xóa tài khoản ${user.fullName}`} onClick={() => { mutation.reset(); setDeleting(user); }} className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-red-700 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>}</td>
      </tr>)}</tbody></table>{!users.length && <p className="py-10 text-center text-sm text-slate-600">Chưa có người dùng nào.</p>}</div></section>
    </>}
    {deleting && <Modal title="Xác nhận xóa tài khoản" onClose={() => setDeleting(null)} busy={mutation.isPending}>
      <div className="p-6"><span className="mb-4 inline-flex rounded-xl bg-red-50 p-3 text-red-700"><AlertTriangle className="h-6 w-6" /></span><h2 className="text-xl font-bold">Xóa tài khoản?</h2><p className="mt-3 text-sm leading-6 text-slate-600">Xóa tài khoản <strong>{deleting.fullName} ({deleting.username})</strong> và toàn bộ dữ liệu liên quan. Thao tác này không thể hoàn tác.</p>{mutation.error && <p role="alert" className="mt-3 text-sm text-red-700">{errorMessage(mutation.error)}</p>}<div className="mt-6 flex justify-end gap-2"><button className="app-secondary" disabled={mutation.isPending} onClick={() => setDeleting(null)}>Giữ tài khoản</button><button className="min-h-11 rounded-xl bg-red-600 px-4 text-sm font-bold text-[var(--on-brand)] disabled:opacity-50" disabled={mutation.isPending} onClick={() => mutation.mutate(deleting.id)}>{mutation.isPending ? 'Đang xóa…' : 'Xóa tài khoản'}</button></div></div>
    </Modal>}
  </div>;
}
