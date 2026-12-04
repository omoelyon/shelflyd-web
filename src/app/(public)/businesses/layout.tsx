import type { Metadata } from 'next';
import { MARKETPLACE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Businesses · Shelflyd',
  description: 'Discover independent African businesses selling on Shelflyd, and shop straight from their own stores.',
  alternates: { canonical: `${MARKETPLACE_URL}/businesses` },
};

export default function BusinessesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
