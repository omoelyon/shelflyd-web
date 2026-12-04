import type { Metadata } from 'next';
import { MARKETPLACE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Products · Shelflyd',
  description: 'Shop products from independent African businesses on Shelflyd: food, fashion, beauty, home and more, with secure payment and pickup or delivery.',
  alternates: { canonical: `${MARKETPLACE_URL}/products` },
};

export default function ProductsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
