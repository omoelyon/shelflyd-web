'use client';

import { useQuery } from '@tanstack/react-query';
import { eventsApi, type OrganiserEvent } from '@/lib/api/events';
import { dayLabel, PARTICIPANT_STATUS } from '@/lib/events';
import { formatMoney } from '@/lib/money';
import BusinessAvatar from '@/components/layout/business-avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { cn, getApiError } from '@/lib/utils';

/** What the event market sold: totals, each business, and each day. Orders from the event's link only. */
export default function OrganiserSales({ event }: { event: OrganiserEvent }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['organiser-event-sales', event.slug],
    queryFn: () => eventsApi.sales(event.slug),
    refetchInterval: 60_000,
  });

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-24 rounded-2xl" /><Skeleton className="h-64 rounded-2xl" /></div>;
  if (!data) return <p className="text-sm text-(--d-muted)">{getApiError(error, 'Sales couldn’t be loaded. Refresh to try again.')}</p>;

  const days = data.byDay.filter((d) => d.eventDay || d.orders > 0 || d.collecting > 0);

  return (
    <div className="space-y-6">
      <section aria-label="Totals" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Orders" value={String(data.orders)} />
        <Stat label="Sales" value={formatMoney(data.sales)} />
        <Stat label="Collect at the event" value={String(data.collectAtEvent)} />
        <Stat label="Collected" value={`${data.collected} of ${data.collectAtEvent}`} />
      </section>
      <p className="text-sm text-(--d-muted)">
        Orders placed through the event market. Amounts are what the items came to, before delivery and fees. Cancelled orders aren&apos;t counted. Updates every minute.
      </p>

      <section aria-labelledby="by-business" className="rounded-2xl bg-(--d-surface) p-5 shadow-card-md sm:p-6">
        <h2 id="by-business" className="text-base font-semibold">By business</h2>
        {data.byBusiness.length === 0 ? (
          <p className="mt-3 text-sm text-(--d-muted)">No businesses are taking part yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[32rem] text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-(--d-muted)">
                  <th className="py-2 pr-3 font-medium">Business</th>
                  <th className="py-2 px-3 text-right font-medium">Orders</th>
                  <th className="py-2 px-3 text-right font-medium">Collect at event</th>
                  <th className="py-2 pl-3 text-right font-medium">Sales</th>
                </tr>
              </thead>
              <tbody>
                {data.byBusiness.map((b) => {
                  const st = b.status && b.status !== 'APPROVED' ? PARTICIPANT_STATUS[b.status] : null;
                  return (
                    <tr key={b.businessId} className="border-t border-(--d-line)">
                      <td className="py-2.5 pr-3">
                        <span className="flex items-center gap-2.5">
                          <BusinessAvatar business={{ name: b.name, logo: b.logo, themeColor: null }} size={28} />
                          <span className="font-medium">{b.name}</span>
                          {st && <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', st.className)}>{st.label}</span>}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{b.orders}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{b.collectAtEvent}</td>
                      <td className="py-2.5 pl-3 text-right font-medium tabular-nums">{formatMoney(b.sales)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="by-day" className="rounded-2xl bg-(--d-surface) p-5 shadow-card-md sm:p-6">
        <h2 id="by-day" className="text-base font-semibold">By day</h2>
        <p className="mt-0.5 text-sm text-(--d-muted)">Orders placed each day, and orders to be collected at the event that day.</p>
        {days.length === 0 ? (
          <p className="mt-3 text-sm text-(--d-muted)">Add the event&apos;s days to see sales day by day.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[32rem] text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-(--d-muted)">
                  <th className="py-2 pr-3 font-medium">Day</th>
                  <th className="py-2 px-3 text-right font-medium">Orders placed</th>
                  <th className="py-2 px-3 text-right font-medium">To collect</th>
                  <th className="py-2 pl-3 text-right font-medium">Sales</th>
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.date} className="border-t border-(--d-line)">
                    <td className="py-2.5 pr-3">
                      <span className="font-medium">{dayLabel(d.date, true)}</span>
                      {d.eventDay && <span className="ml-2 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">Event day</span>}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{d.orders}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{d.collecting}</td>
                    <td className="py-2.5 pl-3 text-right font-medium tabular-nums">{formatMoney(d.sales)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-(--d-surface) p-4 shadow-card-md">
      <p className="text-xs font-medium text-(--d-muted)">{label}</p>
      <p className="mt-1 text-xl font-bold tabular-nums">{value}</p>
    </div>
  );
}
