'use client';

import { useQuery } from '@tanstack/react-query';
import { featuresApi, type FeatureKey, type FeatureMap } from '@/lib/api/features';
import { useOptionalStorefront } from '@/components/storefront/storefront-context';

/** Shelflyd's platform switches and site notice (public; refreshed every minute). */
export function usePlatformFeatures(enabled = true) {
  return useQuery({ queryKey: ['features'], queryFn: featuresApi.platform, staleTime: 60_000, refetchInterval: 120_000, enabled, meta: { silentError: true } });
}

/** The switches for the signed-in seller's own store (dashboard only). Everything counts as on until they load. */
export function useMyFeatures(): { features: FeatureMap; loaded: boolean } {
  const { data } = useQuery({ queryKey: ['my-features'], queryFn: featuresApi.mine, staleTime: 60_000, meta: { silentError: true } });
  return { features: data ?? {}, loaded: !!data };
}

/**
 * Whether a shopper-facing feature is on here: inside a store, that store's switches (with its overrides); elsewhere
 * (marketplace pages and cart), the platform's. Counts as on until known, except features that are off by default.
 */
export function useFeatureOn(key: FeatureKey, fallback = true): boolean {
  const store = useOptionalStorefront();
  const fromStore = store?.info?.features?.[key];
  // Inside a store the answer arrives with the store's details, so the platform list isn't fetched (or polled) there.
  const { data } = usePlatformFeatures(typeof fromStore !== 'boolean' && !store?.info);
  if (typeof fromStore === 'boolean') return fromStore;
  const fromPlatform = data?.features?.[key];
  return typeof fromPlatform === 'boolean' ? fromPlatform : fallback;
}
