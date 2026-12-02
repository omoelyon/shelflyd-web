import apiClient from '@/lib/api/client';
import { safeReturnPath } from '@/lib/auth-redirect';

/** A store's own domain asked for sign-in (?store=shop.brand.com): only plain host names are accepted. */
export function storeHostParam(value: string | null): string | null {
  if (!value) return null;
  const host = value.trim().toLowerCase();
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) ? host : null;
}

/**
 * Signed in on Shelflyd: send the shopper back to the store's own domain with a one-time code,
 * which that domain swaps for a sign-in that only works there. The backend refuses hosts that
 * aren't a live store domain, so this can't be used to bounce people to other sites.
 */
export async function handOffToStore(store: string, from: string | null): Promise<void> {
  const { data } = await apiClient.post<{ code: string }>('/users/store-session', { host: store });
  const back = safeReturnPath(from) ?? '/';
  const url = new URL(`https://${store}/auth/handoff`);
  url.searchParams.set('code', data.code);
  url.searchParams.set('from', back);
  window.location.assign(url.toString());
}
