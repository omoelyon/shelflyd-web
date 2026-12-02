import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  /** Icon fill colour (e.g. '#0058be') */
  accent?: string;
  /** Kept for callers; no longer drawn (the card stays plain). */
  bg?: string;
  /** 'md' is the default dashboard bento size; 'sm' is compact */
  size?: 'sm' | 'md';
  /** Extra wrapper classes */
  className?: string;
}

/**
 * KPI / statistics card. Used in dashboard overview and landing stats bar.
 *
 * Usage:
 *   <StatCard icon={ShoppingBag} label="Total Orders" value={42} accent="#0058be" bg="#eff4ff" />
 */
export default function StatCard({
  icon: Icon,
  label,
  value,
  accent = '#0058be',
  size = 'md',
  className,
}: StatCardProps) {
  const isMd = size === 'md';

  // Calm by design: the label first, then the number; a small grey icon, and colour only when it carries a warning.
  const warn = accent !== '#0058be';
  return (
    <div
      data-slot="stat-card"
      className={cn('rounded-2xl bg-(--d-surface) shadow-card-md', isMd ? 'p-4' : 'p-3', className)}
    >
      <p className="flex items-center gap-1.5 text-xs text-(--d-muted)">
        <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: warn ? accent : '#94a3b8' }} aria-hidden="true" />
        {label}
      </p>
      <p className={cn('mt-1.5 font-bold tabular-nums text-(--d-ink) leading-none', isMd ? 'text-2xl' : 'text-xl')}>{value}</p>
    </div>
  );
}
