'use client';

import Image from 'next/image';
import { CalendarClock, Sparkles } from 'lucide-react';
import { formatDuration, formatShortDay, formatTime, formatWhenShort } from '@/lib/api/bookings';
import { formatMoney } from '@/lib/money';
import { canOptimizeImage } from '@/lib/image';
import { cn } from '@/lib/utils';
import type { AssistantService, TimesCardData } from '@/types/assistant';
import { SfLink } from '../sf-link';
import { useStorefront } from '../storefront-context';

const shell = 'rounded-2xl border border-border bg-card text-card-foreground shadow-sm';

/** Services the assistant recommends: photo, price from, length and the next opening, each opening its booking page. */
export function ServicesCard({ services, onNavigate }: { services: AssistantService[]; onNavigate?: () => void }) {
  const { slug } = useStorefront();
  return (
    <div className="-mx-1 flex snap-x gap-2.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="list" aria-label="Services">
      {services.map((s) => {
        const length = s.minDuration === s.maxDuration ? formatDuration(s.minDuration) : `${formatDuration(s.minDuration)}–${formatDuration(s.maxDuration)}`;
        return (
          <SfLink key={s.id} role="listitem" href={`/storefront/${slug}/book/${s.id}`} onClick={onNavigate}
            className={cn(shell, 'flex w-40 shrink-0 snap-start flex-col overflow-hidden transition-shadow hover:shadow-md')}>
            <span className="relative block aspect-[4/3] w-full bg-muted">
              {s.image ? (
                <Image src={s.image} alt="" fill sizes="160px" unoptimized={!canOptimizeImage(s.image)} className="object-cover" />
              ) : (
                <span className="flex h-full items-center justify-center text-muted-foreground/60" aria-hidden="true"><Sparkles className="h-5 w-5" /></span>
              )}
            </span>
            <span className="flex flex-1 flex-col gap-0.5 p-2.5">
              <span className="line-clamp-2 text-[13px] font-medium leading-snug">{s.name}</span>
              <span className="text-[12px] text-muted-foreground">
                {length}{s.fromPrice != null && <> · <span className="font-semibold text-primary tabular-nums">{formatMoney(s.fromPrice)}</span></>}
              </span>
              <span className="mt-auto pt-1 text-[11px] font-semibold text-primary">
                {s.next ? `Next: ${formatWhenShort(s.next)}` : s.kind === 'CLASS' ? 'New dates soon' : 'Fully booked'}
              </span>
            </span>
          </SfLink>
        );
      })}
    </div>
  );
}

/** Open times (or class dates) as chips; tapping one opens the booking page with that time already chosen. */
export function TimesCard({ card, onNavigate }: { card: TimesCardData; onNavigate?: () => void }) {
  const { slug } = useStorefront();
  const base = `/storefront/${slug}/book/${card.serviceId}`;
  const chip = 'inline-flex h-9 items-center rounded-full border border-border px-3.5 text-[13px] font-semibold tabular-nums transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground';
  return (
    <div className={cn(shell, 'p-3')}>
      <p className="flex items-center gap-2 text-[13px] font-semibold">
        <CalendarClock className="h-4 w-4 text-primary" aria-hidden="true" />
        {card.serviceName}{card.optionName ? ` · ${card.optionName}` : ''}
      </p>
      {card.sessions ? (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {card.sessions.map((x) => (
            <SfLink key={x.sessionId} href={`${base}?session=${x.sessionId}`} onClick={onNavigate} className={chip}>
              {formatShortDay(x.start)}, {formatTime(x.start)}
              <span className="ml-1.5 text-[11px] font-normal opacity-75">{x.seatsLeft} left</span>
            </SfLink>
          ))}
        </div>
      ) : (
        <div className="mt-1 space-y-2.5">
          {(card.days ?? []).map((d) => (
            <div key={d.date}>
              <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{formatShortDay(`${d.date}T12:00:00+01:00`)}</p>
              <div className="flex flex-wrap gap-1.5">
                {d.times.map((t) => (
                  <SfLink key={t} href={`${base}?option=${card.optionId}&at=${encodeURIComponent(t)}`} onClick={onNavigate} className={chip}>
                    {formatTime(t)}
                  </SfLink>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      <SfLink href={base} onClick={onNavigate} className="mt-3 block text-[12px] font-medium text-primary hover:underline">See all times</SfLink>
    </div>
  );
}
