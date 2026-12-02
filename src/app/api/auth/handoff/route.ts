import { NextResponse } from 'next/server';
import { sessionCookie, signedInHintCookie } from '@/lib/session-cookie';
import { isSameOriginRequest } from '@/lib/same-origin';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080';

/**
 * On a store's own domain: swaps the one-time code from shelflyd.com for a sign-in that only
 * works for this store, and keeps it in this domain's own cookie.
 */
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }
  const { code } = await request.json().catch(() => ({ code: null }));
  if (typeof code !== 'string' || code.length > 100) {
    return NextResponse.json({ ok: false, message: 'This sign-in link has expired. Please sign in again.' }, { status: 400 });
  }
  const host = (request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? '').split(',')[0].trim();
  const res = await fetch(`${API_URL}/auth/store-session/redeem`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, host }),
    cache: 'no-store',
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || typeof body.token !== 'string') {
    return NextResponse.json({ ok: false, message: body.message ?? 'This sign-in link has expired. Please sign in again.' }, { status: 400 });
  }
  const response = NextResponse.json({ ok: true });
  response.headers.append('Set-Cookie', sessionCookie(request, body.token, 60 * 60 * 24));
  response.headers.append('Set-Cookie', signedInHintCookie(request, 60 * 60 * 24));
  return response;
}
