'use client';

import { Check, Palette, Wallet } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useId, useState } from 'react';

const colors = [
  ['#3b82f6', 'Xanh dương'], ['#10b981', 'Xanh lá'], ['#ef4444', 'Đỏ'],
  ['#f59e0b', 'Cam'], ['#8b5cf6', 'Tím'], ['#ec4899', 'Hồng'],
  ['#64748b', 'Xám'], ['#14b8a6', 'Xanh ngọc'],
];

export function walletColorStyle(color?: string): CSSProperties {
  const hex = /^#[0-9a-f]{6}$/i.test(color ?? '') ? color! : '#3b82f6';
  return { '--wallet-color': hex, '--wallet-ink': '#ffffff' } as CSSProperties;
}

export function WalletColorPicker({ value, onChange }: { value?: string; onChange: (color: string) => void }) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const selected = /^#[0-9a-f]{6}$/i.test(value ?? '') ? value! : '#3b82f6';
  const text = draft ?? selected;
  const invalid = !/^#?[0-9a-f]{6}$/i.test(text);
  function choose(color: string) { setDraft(null); onChange(color.toLowerCase()); }
  return <div className="space-y-4">
    <div className="flex items-end gap-3">
      <label className="wallet-color-control" title="Mở bảng chọn màu">
        <input type="color" aria-label="Chọn màu tùy ý" value={selected} onChange={event => choose(event.target.value)} />
        <Palette className="h-5 w-5" aria-hidden="true" />
      </label>
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="mb-1.5 block text-xs font-semibold">Mã màu HEX</label>
        <input id={id} className="app-field font-mono uppercase" value={text} spellCheck={false} autoComplete="off"
          maxLength={7} aria-invalid={invalid} aria-describedby={`${id}-hint`}
          onChange={event => {
            const next = event.target.value; setDraft(next);
            if (/^#?[0-9a-f]{6}$/i.test(next)) onChange(`#${next.replace('#', '')}`.toLowerCase());
          }} onBlur={() => setDraft(null)} />
      </div>
    </div>
    <p id={`${id}-hint`} className="text-xs text-slate-600" role={invalid ? 'alert' : undefined}>
      {invalid ? 'Nhập đủ 6 ký tự từ 0–9, A–F. Màu đã chọn được giữ nguyên.' : 'Chọn bất kỳ màu nào hoặc nhập mã HEX, ví dụ #12B8A6.'}
    </p>
    <div role="group" aria-label="Màu sắc ví" className="flex flex-wrap gap-2">
      {colors.map(([color, name]) => <button key={color} type="button" aria-label={name}
        aria-pressed={value?.toLowerCase() === color} onClick={() => choose(color)}
        className="wallet-swatch" style={{ backgroundColor: color }}>
        {value?.toLowerCase() === color && <Check className="h-5 w-5" aria-hidden="true" />}
      </button>)}
    </div>
    <div className="wallet-preview wallet-surface flex items-center gap-3 rounded-xl p-3" style={walletColorStyle(value)}>
      <Wallet className="h-5 w-5" aria-hidden="true" />
      <div><span className="text-sm font-semibold">Xem trước màu ví</span><p className="mt-1 text-xs">1.250.000 ₫</p></div>
      <span className="ml-auto text-xs font-mono uppercase">{selected}</span>
    </div>
  </div>;
}
