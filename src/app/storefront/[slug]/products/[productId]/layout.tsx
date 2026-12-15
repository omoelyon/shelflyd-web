import type { Metadata } from 'next';
import { jsonLdText } from '@/lib/seo';
import { fetchProduct, fetchStore, productJsonLd, productMetadata } from '@/lib/storefront/server';

interface Props {
  children: React.ReactNode;
  params: Promise<{ slug: string; productId: string }>;
}

/** Each product page is built on its first visit and then cached, like the store's other pages. */
export function generateStaticParams() {
  return [];
}

/** A shared product link shows the product (name, price, photo) with the store's name, not just the store. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, productId } = await params;
  const [info, product] = await Promise.all([fetchStore(slug), fetchProduct(slug, productId)]);
  // Unknown or hidden product: leave the store's own metadata (inherited from the layout above) in place.
  if (!info || !product) return {};
  return productMetadata(slug, info, product);
}

/** The product page, plus the product's details in the form search engines read (price, stock, store). */
export default async function ProductLayout({ children, params }: Props) {
  const { slug, productId } = await params;
  // The same requests as generateMetadata above: Next answers both from one fetch.
  const [info, product] = await Promise.all([fetchStore(slug), fetchProduct(slug, productId)]);
  return (
    <>
      {info && product && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(productJsonLd(slug, info, product)) }} />
      )}
      {children}
    </>
  );
}
