import Link from 'next/link';
import { LucideIcon } from 'lucide-react';
import { ReactNode } from 'react';

export function MetricCard({ label, value, caption, icon: Icon, tone = 'blue', href }: {
  label: string; value: ReactNode; caption?: string; icon?: LucideIcon;
  tone?: 'gold' | 'mint' | 'peach' | 'purple' | 'blue'; href?: string;
}) {
  const content = <>
    {Icon && <span className="metric-symbol"><Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} /></span>}
    <p className="metric-label">{label}</p><p className="metric-value">{value}</p>
    {caption && <p className="metric-caption">{caption}</p>}
  </>;
  return href ? <Link href={href} className={`metric-card metric-${tone}`}>{content}</Link> : <div className={`metric-card metric-${tone}`}>{content}</div>;
}
