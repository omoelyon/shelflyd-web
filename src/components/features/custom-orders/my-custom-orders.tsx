'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Ruler, Scissors } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { customOrdersApi, shortDay } from '@/lib/api/custom-orders';
import { storefrontUrl } from '@/lib/storefront/url';
import { cn } from '@/lib/utils';

/**
 * The customer's custom orders (from tailors and other makers) on their account page, each opening its tracking page,
 * plus the way to their measurements. Shows only the measurements link for people with no custom orders.
 */
export default function MyCustomOrders() {
  const { data = [] } = useQuery({ queryKey: ['my-custom-orders'], queryFn: customOrdersApi.mine, meta: { silentError: true } });
  const open = data.filter((o) => o.status === 'SENT' || o.status === 'ACTIVE');
  const list = [...open, ...data.filter((o) => !open.includes(o))].slice(0, 6);
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="flex items-center gap-2 text-base"><Scissors className="h-4 w-4" /> Custom orders</CardTitle>
        <Link href="/account/measurements" className="flex items-center gap-1 text-xs text-primary hover:underline"><Ruler className="h-3 w-3" /> My measurements</Link>
      </CardHeader>
      <CardContent className="space-y-2">
        {list.length === 0 ? (
          <p className="text-sm text-muted-foreground">Clothes made to your size show up here, and your measurements stay in <Link href="/account/measurements" className="text-primary hover:underline">My measurements</Link>.</p>
        ) : list.map((o) => {
          const stage = o.stages.find((s) => s.current)?.name;
          const label = o.status === 'CANCELLED' ? 'Cancelled' : o.status === 'DONE' ? 'Complete' : !o.accepted ? 'Waiting for you' : stage;
          return (
            <a key={o.token} href={storefrontUrl(o.storeSlug, `/custom/${o.token}`)}
              className={cn('flex items-center gap-3 rounded-xl border border-border p-3 transition-colors hover:bg-muted/40', (o.status === 'DONE' || o.status === 'CANCELLED') && 'opacity-80')}>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{o.title}</span>
                <span className="block truncate text-xs text-muted-foreground">{o.storeName}{o.readyBy && o.status === 'ACTIVE' ? ` · ready by ${shortDay(o.readyBy)}` : ''}</span>
              </span>
              <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold', !o.accepted && o.status === 'SENT' ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400' : 'bg-muted text-muted-foreground')}>{label}</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </a>
          );
        })}
      </CardContent>
    </Card>
  );
}
