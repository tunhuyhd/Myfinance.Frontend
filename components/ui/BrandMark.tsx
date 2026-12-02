export function BrandMark({ className = 'h-6 w-6' }: { className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" className={className}>
    <path d="M6 24V8.5C10.1 7.4 13.4 8.2 16 11c2.6-2.8 5.9-3.6 10-2.5V24c-3.8-1-7.1-.3-10 2-2.9-2.3-6.2-3-10-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M16 11v15M10 13.5l2.8.7M10 17.5l2.8.7M20 13.5l2-.5M20 17.5l2-.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>;
}
