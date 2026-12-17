'use client';

import { useQuery } from '@tanstack/react-query';
import { bookingsApi } from '@/lib/api/bookings';
import { useStorefront } from '../storefront-context';

/** The store's services when it takes bookings (nothing is fetched for stores that don't). */
export function useStoreServices() {
  const { slug, info } = useStorefront();
  const enabled = info?.features?.SERVICE_BOOKINGS === true;
  const services = useQuery({
    queryKey: ['storefront', slug, 'services'],
    queryFn: () => bookingsApi.services(slug),
    enabled,
    meta: { silentError: true },
  });
  // Next free times change with every booking, so they're always fetched fresh (not from the page cache).
  const next = useQuery({
    queryKey: ['storefront-live', slug, 'services-next'],
    queryFn: () => bookingsApi.nextOpenings(slug),
    enabled: enabled && (services.data?.services.length ?? 0) > 0,
    staleTime: 30_000,
    meta: { silentError: true },
  });
  const list = services.data?.enabled ? services.data.services : [];
  return { enabled, services: list, staff: services.data?.staff ?? [], next: next.data ?? {}, isLoading: services.isLoading && enabled };
}
