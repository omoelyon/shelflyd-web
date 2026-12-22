'use client';

import SectionList from '@/components/storefront/section-renderer';
import { useStorefront } from '@/components/storefront/storefront-context';
import ServicesBlock from '@/components/storefront/bookings/services-block';
import StylesBlock from '@/components/storefront/custom-orders/styles-block';
import { useQuery } from '@tanstack/react-query';
import { storefrontApi } from '@/lib/api/storefront';

/**
 * The storefront home page is whatever sections the business's design lists (Classic: a hero and the products).
 * A store that takes bookings also shows its services first (see ServicesBlock), only when it lists some, unless the
 * owner placed a Services section themselves. A store with made-to-measure styles shows them next (see StylesBlock).
 */
export default function StorefrontHomePage() {
  const { slug, design } = useStorefront();
  const sections = design.pages.home.sections;
  const productSection = sections.some((s) => !s.hidden && (s.type === 'products' || s.type === 'featured'));
  // The same first page the products section loads (shared, not fetched twice): "Shop products" only when there are some.
  const { data: firstPage } = useQuery({
    queryKey: ['storefront', slug, 'products', 0, null],
    queryFn: () => storefrontApi.getProducts(slug, 0, 20),
    enabled: productSection,
  });
  const hasProducts = productSection && (firstPage?.content?.length ?? 0) > 0;
  // Services go under the store's hero (its welcome), above everything else.
  const heroFirst = sections[0]?.type === 'hero' && !sections[0].hidden;
  // Once the owner adds a Services section in the editor, it goes where they put it (or stays hidden if they hid it).
  const placed = sections.some((s) => s.type === 'services');
  return (
    <div className="pb-10">
      {heroFirst && <SectionList sections={sections.slice(0, 1)} />}
      {!placed && <ServicesBlock hasProducts={hasProducts} />}
      <StylesBlock />
      <div id="shop">
        <SectionList sections={heroFirst ? sections.slice(1) : sections} />
      </div>
    </div>
  );
}
