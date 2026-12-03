import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { businessesApi } from '@/lib/api/businesses';
import { useAuthStore } from '@/stores/auth.store';

/**
 * Resolves whether the current user owns or belongs to a business (as owner
 * or active team member). A 404 from GET /business/profile means "no
 * business" — that's an expected outcome here, not a transient failure, so
 * this never retries.
 */
export function useMyBusiness() {
  const { isAuthenticated, hasHydrated, authChecked } = useAuthStore();

  const query = useQuery({
    queryKey: ['business-profile'],
    // Wait for the persisted auth state to load before deciding whether to fetch —
    // otherwise a hard reload briefly sees isAuthenticated's default (false) and
    // concludes "no business" before the real token is even read from storage.
    queryFn: businessesApi.getProfile,
    enabled: hasHydrated && isAuthenticated,
    retry: false,
    // A 404 here just means "this user has no business" — an expected, common
    // outcome for buyers, not a failure worth surfacing as an error toast.
    meta: { silentError: true },
  });

  const status = isAxiosError(query.error) ? query.error.response?.status : undefined;
  return {
    business: query.data,
    hasBusiness: !!query.data,
    // Signed in, and the server says this account has no business (404): the one case for "Register your business".
    noBusiness: status === 404,
    // Signed out (no sign-in, or it ended): the login page, not the register page.
    signedOut: hasHydrated && authChecked && !isAuthenticated,
    // Anything else (server down, network): an error to retry, never "you have no business".
    failed: query.isError && status !== 404 && status !== 401,
    retry: () => query.refetch(),
    // Not signed in yet may only mean the sign-in check is still running (e.g. first visit to app.shelflyd.com after
    // signing in on shelflyd.com), so wait for it before concluding there is no business.
    isChecking: !hasHydrated || (!isAuthenticated && !authChecked) || (isAuthenticated && query.isLoading),
  };
}
