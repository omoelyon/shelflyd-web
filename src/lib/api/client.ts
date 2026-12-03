import axios from 'axios';
import { loginHref } from '@/lib/auth-redirect';
import { useAuthStore } from '@/stores/auth.store';

// SHF-15: no Authorization header is attached here — the session lives only in the
// httpOnly cookie set by /api/auth/set-cookie. Every request below is same-origin
// (proxied by next.config.ts's rewrite to the backend), so the browser sends that
// cookie automatically; the backend's JwtAuthenticationFilter already accepts it as a
// fallback when no Authorization header is present. Verified live: a request with only
// the cookie (no header at all) authenticates correctly through the rewrite.
const apiClient = axios.create({
  baseURL: '/api/v1',
  headers: { 'Content-Type': 'application/json' },
});

// A 401 means the sign-in has ended (expired, or signed out by a password change). The stale cookie is cleared first —
// otherwise the route guard still sees it and lets the person back into a dashboard that can't load — then, in the
// signed-in areas, they go to the right login page and come back here after. Public pages just carry on signed out.
const SIGNED_IN_AREAS = ['/dashboard', '/admin', '/account', '/checkout', '/invites'];
let endingSession = false;

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined' && !endingSession) {
      const path = window.location.pathname;
      const onLoginPage = path.startsWith('/auth') || path === '/dashboard/login' || path === '/admin/login';
      if (!onLoginPage) {
        endingSession = true;
        useAuthStore.getState().logout();
        const back = encodeURIComponent(path + window.location.search);
        const login = path.startsWith('/admin') ? '/admin/login'
          : path.startsWith('/dashboard') ? `/dashboard/login?from=${back}`
          : loginHref();
        const leave = SIGNED_IN_AREAS.some((area) => path.startsWith(area));
        void fetch('/api/auth/clear-cookie', { method: 'POST' })
          .catch(() => undefined)
          .finally(() => {
            if (leave) window.location.assign(login);
            else endingSession = false;
          });
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
