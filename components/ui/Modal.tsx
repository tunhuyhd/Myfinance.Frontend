'use client';

import { ReactNode, useEffect, useRef } from 'react';

/** Native dialog supplies focus containment, inert background and focus restoration. */
export function Modal({ title, children, onClose, busy = false, wide = false }: {
  title: string; children: ReactNode; onClose: () => void; busy?: boolean; wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog?.showModal();
    return () => { dialog?.close(); previous?.focus(); };
  }, []);
  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      // An open listbox handles the first Escape; the dialog handles the next.
      if (ref.current?.querySelector('[role="listbox"]')) return;
      event.preventDefault();
      event.stopPropagation();
      if (!busy) onClose();
    }
    document.addEventListener('keydown', escape, true);
    return () => document.removeEventListener('keydown', escape, true);
  }, [busy, onClose]);
  return <dialog ref={ref} aria-label={title} aria-busy={busy}
    onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}
    className={`app-modal fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] overflow-y-auto rounded-2xl bg-white p-0 text-slate-900 backdrop:bg-slate-950/50 ${wide ? 'max-w-lg' : 'max-w-md'}`}>
    {children}
  </dialog>;
}
