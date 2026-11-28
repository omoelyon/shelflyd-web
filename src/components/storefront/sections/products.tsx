'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Package, Search, X } from 'lucide-react';
import { storefrontApi } from '@/lib/api/storefront';
import type { ProductsSection } from '@/lib/storefront/design';
import SetsEntryRow from '@/components/features/cart-sets/sets-entry-row';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useCategoryFilter } from '../category-filter';
import { useStorefront } from '../storefront-context';
import { ProductTile, productGridClass, productSkeletonHeight } from './product-grid';

export default function Products({ section }: { section: ProductsSection }) {
  const { slug, info } = useStorefront();
  const { title, columns, showSearch, showSets } = section.props;
  const { category, setCategory } = useCategoryFilter();
  // The page number belongs to the category it was chosen under, so picking another category starts again at page 1.
  const [pageState, setPageState] = useState<{ category: number | null; page: number }>({ category: null, page: 0 });
  const page = pageState.category === category ? pageState.page : 0;
  const setPage = (update: (p: number) => number) => setPageState({ category, page: update(page) });
  const [search, setSearch] = useState('');

  const { data: productsPage, isLoading: prodLoading } = useQuery({
    queryKey: ['storefront', slug, 'products', page, category],
    queryFn: () => storefrontApi.getProducts(slug, page, 20, category == null ? undefined : String(category)),
    enabled: !!slug,
  });

  // The picked category's name, for the "Showing: Drinks" note (a collection tile can filter without chips on the page).
  const { data: categories } = useQuery({
    queryKey: ['storefront', slug, 'categories'],
    queryFn: () => storefrontApi.getCategories(slug),
    enabled: !!slug && category != null,
  });
  const categoryName = category != null ? categories?.find((c) => c.id === category)?.name : undefined;

  const filtered = productsPage?.content?.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description?.toLowerCase().includes(search.toLowerCase()),
  );

  const grid = productGridClass(section.variant, columns);
  const skeletonHeight = productSkeletonHeight(section.variant);

  return (
    <section id="sf-products" aria-label={title || 'Products'} className="max-w-7xl mx-auto scroll-mt-20 px-4 pt-10">
      <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between">
        <h2 className="text-xl font-semibold">{title || 'Products'}</h2>
        {showSearch && (
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              aria-label="Search products"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}
      </div>

      {category != null && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm" aria-live="polite">
          <span className="text-muted-foreground">Showing</span>
          <span className="rounded-full bg-primary px-3 py-1 font-medium text-primary-foreground">{categoryName ?? 'one category'}</span>
          <button
            type="button"
            onClick={() => setCategory(null)}
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Show everything
          </button>
        </div>
      )}

      {showSets && info && <SetsEntryRow businessId={info.id} businessName={info.name} />}

      {prodLoading ? (
        <div className={grid}>
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className={cn(skeletonHeight, 'rounded-xl')} />
          ))}
        </div>
      ) : !filtered?.length ? (
        <div className="text-center py-16 space-y-3">
          <Package className="h-12 w-12 text-muted-foreground mx-auto" />
          <p className="text-muted-foreground">
            {search ? 'No products match your search.' : category != null ? 'No products in this category.' : 'No products listed yet.'}
          </p>
        </div>
      ) : (
        <>
          <div className={grid}>
            {filtered.map((product, i) => (
              <ProductTile key={product.id} product={product} look={section.variant} index={i} />
            ))}
          </div>

          {productsPage && productsPage.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-10">
              <Button variant="outline" disabled={productsPage.first} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {productsPage.pageable.pageNumber + 1} of {productsPage.totalPages}
              </span>
              <Button variant="outline" disabled={productsPage.last} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
