import { Loader2, AlertCircle } from 'lucide-react';

export function LoadingState({ label = 'Đang tải dữ liệu…' }: { label?: string }) {
  return <div role="status" className="flex min-h-40 items-center justify-center gap-3 text-sm text-slate-600"><Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" />{label}</div>;
}

export function ErrorState({ onRetry, message = 'Không thể tải dữ liệu. Vui lòng thử lại.' }: { onRetry: () => void; message?: string }) {
  return <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
    <AlertCircle className="h-5 w-5 shrink-0" /><p className="min-w-0 flex-1">{message}</p>
    <button onClick={onRetry} className="min-h-11 rounded-lg px-3 font-semibold underline underline-offset-4">Thử lại</button>
  </div>;
}
