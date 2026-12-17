'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarCheck, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { bookingsApi, formatTime, formatShortDay, type CustomerBooking } from '@/lib/api/bookings';
import { storefrontUrl } from '@/lib/storefront/url';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';

const STATUS: Record<string, { label: string; tone: string }> = {
  CONFIRMED: { label: 'Booked', tone: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' },
  COMPLETED: { label: 'Done', tone: 'bg-muted text-muted-foreground' },
  NO_SHOW: { label: 'Missed', tone: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' },
  CANCELLED: { label: 'Cancelled', tone: 'bg-muted text-muted-foreground' },
};

/**
 * The customer's bookings on their account page: upcoming first (soonest at the top), then the most recent past ones.
 * Each opens the booking's own page, where it can be moved or cancelled. Renders nothing for people who never booked.
 */
export default function MyBookings() {
  const { data = [] } = useQuery({ queryKey: ['my-bookings'], queryFn: bookingsApi.mine, meta: { silentError: true } });
  const [now] = useState(() => Date.now());
  const shown = data.filter((b) => STATUS[b.booking.status]);
  if (shown.length === 0) return null;
  const upcoming = shown
    .filter((b) => b.booking.status === 'CONFIRMED' && Date.parse(b.booking.end) > now)
    .sort((a, b) => a.booking.start.localeCompare(b.booking.start));
  const past = shown.filter((b) => !upcoming.includes(b)).sort((a, b) => b.booking.start.localeCompare(a.booking.start));
  const list = [...upcoming, ...past].slice(0, 6);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarCheck className="h-4 w-4" /> My bookings
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {list.map((b) => <Row key={b.booking.id} item={b} upcoming={upcoming.includes(b)} />)}
      </CardContent>
    </Card>
  );
}

function Row({ item, upcoming }: { item: CustomerBooking; upcoming: boolean }) {
  const { booking: b } = item;
  const status = STATUS[b.status];
  return (
    <a href={storefrontUrl(item.storeSlug, `/booking/${item.manageToken}`)}
      className={cn('flex items-center gap-3 rounded-xl border border-border p-3 transition-colors hover:bg-muted/40', !upcoming && 'opacity-80')}>
      <span className="flex w-12 shrink-0 flex-col items-center rounded-lg bg-primary/10 py-1.5 text-primary">
        <span className="text-[10px] font-semibold uppercase">{formatShortDay(b.start).split(' ')[0]}</span>
        <span className="text-lg font-bold leading-none tabular-nums">{formatShortDay(b.start).split(' ')[1]}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{b.serviceName}{b.staffName ? ` with ${b.staffName}` : ''}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {item.storeName} · {formatTime(b.start)}
          {upcoming && b.balanceDue > 0 && !b.balancePaidAt ? ` · ${formatMoney(b.balanceDue)} to pay there` : ''}
        </span>
      </span>
      <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium', status.tone)}>{status.label}</span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </a>
  );
}
