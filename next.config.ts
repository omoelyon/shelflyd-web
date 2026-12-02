import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Development only: lets the dev server be opened as app.shelflyd.localhost / admin.shelflyd.localhost / acme.shelflyd.localhost
  // to try the separate dashboard, admin and store addresses locally.
  allowedDevOrigins: ['*.localhost', '*.shelflyd.localhost'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'ui-avatars.com' },
      { protocol: 'https', hostname: 'api.shelflyd.com' },
      // Local backend photos in development only: in production this would let the image optimizer fetch from localhost.
      ...(process.env.NODE_ENV === 'production' ? [] : [{ protocol: 'http' as const, hostname: 'localhost' }]),
      { protocol: 'https', hostname: '*.r2.dev' },
      // Your own photo domain(s) for R2 (e.g. media.shelflyd.com), so they are resized too. Keep in step with src/lib/image.ts.
      ...(process.env.NEXT_PUBLIC_IMAGE_HOSTS ?? '')
        .split(',')
        .map((h) => h.trim())
        .filter(Boolean)
        .map((hostname) => ({ protocol: 'https' as const, hostname })),
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          // Only our own pages may frame ours (the editor's live preview is same-origin), so the
          // dashboard and admin can't be loaded invisibly inside another site and clicked through.
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080'}/:path*`,
      },
    ];
  },
};

export default nextConfig;
