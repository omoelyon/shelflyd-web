/**
 * True only for a request made by our own page on this same host. The cookie routes use it so
 * another website can't sign a visitor into the attacker's account (or out of theirs) by
 * posting a form at them: browsers always send Origin (and Sec-Fetch-Site) on such posts.
 */
export function isSameOriginRequest(request: Request): boolean {
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return false;
  const origin = request.headers.get('origin');
  if (!origin) return false;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  try {
    return !!host && new URL(origin).host === host;
  } catch {
    return false;
  }
}
