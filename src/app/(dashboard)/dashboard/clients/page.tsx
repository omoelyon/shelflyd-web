'use client';

import { useDeferredValue, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Mail, MessageCircle, Phone, Search, UserMinus } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { clientsApi, type ClientSource, type StoreClient } from '@/lib/api/clients';
import { getApiError } from '@/lib/utils';

const SOURCE_LABEL: Record<ClientSource, string> = { LIST: 'On your list', BOOKING: 'Booked', ORDER: 'Bought' };

const lastSeen = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' }).format(new Date(iso)) : '';

/** "08031234567" → "2348031234567" for a WhatsApp link (Nigerian numbers), else the digits as they are. */
const waNumber = (phone: string) => {
  const d = phone.replace(/\D/g, '');
  return d.startsWith('0') && d.length === 11 ? `234${d.slice(1)}` : d;
};

/**
 * Everyone who has dealt with the store in one list: people who joined its list on the store, booked or bought.
 * One person shows once (matched by email, else phone). The owner can download it as a spreadsheet for their own
 * messages, or take someone off their list.
 */
export default function ClientsPage() {
  const qc = useQueryClient();
  const [query, setQuery] = useState('');
  const q = useDeferredValue(query.trim());
  const { data, isLoading } = useQuery({ queryKey: ['clients', q], queryFn: () => clientsApi.list(q) });
  const [downloading, setDownloading] = useState(false);

  const remove = useMutation({
    mutationFn: (email: string) => clientsApi.removeFromList(email),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['clients'] }); toast.success('Taken off your list.'); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t take them off your list.')),
  });

  const download = async () => {
    setDownloading(true);
    try {
      const url = URL.createObjectURL(await clientsApi.csv());
      const a = document.createElement('a');
      a.href = url;
      a.download = `clients-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(getApiError(e, 'We couldn’t download the list.'));
    } finally {
      setDownloading(false);
    }
  };

  const clients = data?.clients ?? [];
  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader title="Clients" subtitle="Everyone who joined your list, booked or bought from you." />

      <div className="grid grid-cols-2 gap-3 sm:max-w-md">
        <div className="rounded-2xl bg-(--d-surface) p-4 shadow-card-md">
          <p className="text-xs text-(--d-muted)">Clients</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{isLoading ? '–' : q ? clients.length : data?.total ?? 0}</p>
        </div>
        <div className="rounded-2xl bg-(--d-surface) p-4 shadow-card-md">
          <p className="text-xs text-(--d-muted)">On your list</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{isLoading ? '–' : data?.onList ?? 0}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 sm:max-w-sm">
          <span className="sr-only">Search clients</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--d-muted)" aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, email or phone"
            className="h-11 w-full rounded-xl border border-(--d-line) bg-(--d-surface) pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-(--d-accent)" />
        </label>
        <button type="button" onClick={download} disabled={downloading || (data?.total ?? 0) === 0}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-(--d-strong) px-4 text-sm font-semibold text-white disabled:opacity-50">
          <Download className="h-4 w-4" aria-hidden="true" /> {downloading ? 'Preparing…' : 'Download (CSV)'}
        </button>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : clients.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-(--d-line) p-8 text-center text-sm text-(--d-muted)">
          {q ? 'No one matches that search.' : (
            <>No clients yet. Add a <strong className="text-(--d-ink)">Join the list</strong> section to your store (Storefront › Edit) so visitors can sign up, and everyone who books or buys shows here too.</>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-(--d-line) overflow-hidden rounded-2xl bg-(--d-surface) shadow-card-md">
          {clients.map((c) => <Row key={c.email ?? c.phone ?? c.name} client={c} onRemove={(email) => remove.mutate(email)} removing={remove.isPending} />)}
        </ul>
      )}
      {(data?.total ?? 0) > 0 && (
        <p className="text-xs text-(--d-muted)">
          Only message people who joined your list or dealt with you, and stop if they ask. The download opens in Excel or Google Sheets.
        </p>
      )}
    </div>
  );
}

function Row({ client: c, onRemove, removing }: { client: StoreClient; onRemove: (email: string) => void; removing: boolean }) {
  const onList = c.sources.includes('LIST');
  return (
    <li className="flex flex-wrap items-center gap-3 p-4">
      <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--d-line) font-semibold text-(--d-ink)">
        {(c.name ?? c.email ?? '?').charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{c.name ?? c.email ?? c.phone}</p>
        <p className="truncate text-sm text-(--d-muted)">{[c.email, c.phone].filter(Boolean).join(' · ')}</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {c.sources.map((s) => (
            <span key={s} className="rounded-full bg-(--d-line) px-2 py-0.5 text-[11px] font-medium text-(--d-ink)">
              {s === 'BOOKING' && c.bookings > 1 ? `Booked ×${c.bookings}` : s === 'ORDER' && c.orders > 1 ? `Bought ×${c.orders}` : SOURCE_LABEL[s]}
            </span>
          ))}
          {c.lastSeen && <span className="px-1 text-[11px] text-(--d-muted)">Last seen {lastSeen(c.lastSeen)}</span>}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {c.phone && (
          <>
            <a href={`tel:${c.phone}`} aria-label={`Call ${c.name ?? c.phone}`} className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-(--d-line)">
              <Phone className="h-4 w-4" />
            </a>
            <a href={`https://wa.me/${waNumber(c.phone)}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${c.name ?? c.phone}`}
              className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-(--d-line)">
              <MessageCircle className="h-4 w-4" />
            </a>
          </>
        )}
        {c.email && (
          <a href={`mailto:${c.email}`} aria-label={`Email ${c.name ?? c.email}`} className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-(--d-line)">
            <Mail className="h-4 w-4" />
          </a>
        )}
        {onList && c.email && (
          <button type="button" disabled={removing} onClick={() => onRemove(c.email!)} aria-label={`Take ${c.name ?? c.email} off your list`}
            title="Take off your list" className="flex h-10 w-10 items-center justify-center rounded-xl text-(--d-muted) hover:bg-(--d-line) hover:text-(--d-ink)">
            <UserMinus className="h-4 w-4" />
          </button>
        )}
      </div>
    </li>
  );
}
