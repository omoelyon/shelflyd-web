import type { Metadata, Viewport } from 'next';
import { COLOR_MODE_SCRIPT } from '@/lib/color-mode-script';
import { Manrope, Inter, Fraunces, Cormorant_Garamond, Bricolage_Grotesque } from 'next/font/google';
import './globals.css';
import Providers from '@/components/providers';
import PWARegister from '@/components/pwa-register';
import { APP_DOMAIN } from '@/lib/storefront/url';

const manrope = Manrope({
  variable: '--font-manrope',
  subsets: ['latin'],
  display: 'swap',
});

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
});

// Storefront fonts a seller can choose. Not preloaded: the browser only downloads them on a page that uses them.
const fraunces = Fraunces({
  variable: '--font-fraunces',
  subsets: ['latin'],
  style: ['normal', 'italic'],
  display: 'swap',
  preload: false,
});

const cormorant = Cormorant_Garamond({
  variable: '--font-cormorant',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
  preload: false,
});

const bricolage = Bricolage_Grotesque({
  variable: '--font-bricolage',
  subsets: ['latin'],
  display: 'swap',
  preload: false,
});

const SITE_TITLE = 'Shelflyd · Your own online store, in minutes';
const SITE_DESCRIPTION =
  'Beautiful templates, ordering by chat, secure payments, orders, stock and your own domain. Buy and sell on Shelflyd, the platform for African businesses.';

export const metadata: Metadata = {
  // Link previews (WhatsApp, X, LinkedIn, iMessage) need absolute URLs; pages that set their own (stores, products) keep theirs.
  metadataBase: new URL(`https://www.${APP_DOMAIN}`),
  title: 'Shelflyd · Shop local businesses online',
  description: 'Buy and sell anything on Shelflyd, the platform for African businesses.',
  openGraph: {
    type: 'website',
    siteName: 'Shelflyd',
    url: '/',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    // 1200×630 JPEG under 300 KB: the size WhatsApp shows as a large preview.
    images: [{ url: '/og/shelflyd.jpg', width: 1200, height: 630, alt: 'Shelflyd: your own online store, in minutes' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ['/og/shelflyd.jpg'],
  },
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Shelflyd',
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/icons/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#091426',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning className={`${inter.variable} ${manrope.variable} ${fraunces.variable} ${cormorant.variable} ${bricolage.variable}`}>
      <head>
        {/* Static, no user data: applies the dashboard's dark mode before the first paint. */}
        <script dangerouslySetInnerHTML={{ __html: COLOR_MODE_SCRIPT }} />
      </head>
      <body className="antialiased">
        <PWARegister />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
