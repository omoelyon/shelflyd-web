import { NextResponse } from 'next/server';
import { sessionCookie, signedInHintCookie, staleHostOnlyCookie } from '@/lib/session-cookie';
import { isSameOriginRequest } from '@/lib/same-origin';

export async function POST(request: Request) {
  if (!isSameOriginRequest(request) || !request.headers.get('content-type')?.includes('application/json')) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }
  const { token } = await request.json();
  if (typeof token !== 'string' || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const response = NextResponse.json({ ok: true });
  response.headers.append('Set-Cookie', sessionCookie(request, token, 60 * 60 * 24 * 7)); // 7 days
  response.headers.append('Set-Cookie', signedInHintCookie(request, 60 * 60 * 24 * 7));
  const stale = staleHostOnlyCookie(request);
  if (stale) response.headers.append('Set-Cookie', stale);
  return response;
}
