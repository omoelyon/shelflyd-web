'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { businessesApi } from '@/lib/api/businesses';
import { cn } from '@/lib/utils';

/** Store names by id, from the admin's list of all stores (fetched once and shared by every StoreLink on the page). */
export function useStoreNames(): Map<number, string> {
  const { data } = useQuery({ queryKey: ['admin-businesses-all'], queryFn: businessesApi.adminListAll, staleTime: 60_000 });
  return useMemo(() => new Map((data ?? []).map((b) => [b.id, b.name])), [data]);
}

/** A store's name, linking to its business page in the admin. */
export default function StoreLink({ id, className }: { id: number; className?: string }) {
  const names = useStoreNames();
  return (
    <Link href={`/admin/businesses/${id}`} className={cn('hover:underline', className)}>
      {names.get(id) ?? `Store #${id}`}
    </Link>
  );
}
