'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { storefrontApi } from '@/lib/api/storefront';
import { readableTextOn, type CollectionItem, type CollectionsSection } from '@/lib/storefront/design';
import { cn } from '@/lib/utils';
import { useCategoryFilter } from '../category-filter';
import { stagger } from '../motion';
import { useStorefront } from '../storefront-context';
import SafeImage from './safe-image';
import SectionLink from './section-link';

const COLUMNS: Record<number, string> = { 1: 'sm:grid-cols-1', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-2 lg:grid-cols-4' };

/**
 * A tile's link. With none, it scrolls down to the products, first filtering them to the category of the same name
 * when the store has one ("Drinks" shows the drinks).
 */
function TileLink({ item, className, children, label }: { item: CollectionItem; className: string; children: React.ReactNode; label: string }) {
  const { slug } = useStorefront();
  const { setCategory } = useCategoryFilter();
  const { data: categories } = useQuery({
    queryKey: ['storefront', slug, 'categories'],
    queryFn: () => storefrontApi.getCategories(slug),
    enabled: !!slug && !item.link.trim(),
  });
  if (item.link.trim()) {
    return (
      <SectionLink href={item.link} className={className} aria-label={label}>
        {children}
      </SectionLink>
    );
  }
  const match = categories?.find((c) => c.name.trim().toLowerCase() === item.title.trim().toLowerCase());
  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      onClick={() => {
        if (match) setCategory(match.id);
        document.getElementById('sf-products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }}
    >
      {children}
    </button>
  );
}

/**
 * Up to 4 collections side by side. Tiles: tall photos with the name and a button over them. Panels: a row of text
 * panels (with a small photo when there is one), the second in the brand colour. Circles: round photos with the name
 * underneath, like the categories on a menu.
 */
export default function Collections({ section }: { section: CollectionsSection }) {
  const { design } = useStorefront();
  const primary = design.theme.primary;
  const items = section.props.items.filter((i) => i.title.trim() || i.image.trim());
  if (!items.length) return null;
  const title = section.props.title.trim();
  const cols = COLUMNS[items.length] ?? COLUMNS[3];

  return (
    <section aria-label={title || 'Collections'} className="mx-auto max-w-7xl px-4 pt-10">
      {title && <h2 className={cn('mb-5 text-2xl font-semibold', section.variant === 'circles' && 'sm:text-center')}>{title}</h2>}
      {section.variant === 'circles' ? (
        <ul className="-mx-4 flex snap-x gap-5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:justify-center sm:gap-8 sm:overflow-visible sm:px-0">
          {items.map((item, i) => (
            <li key={i} className="sf-rise shrink-0 snap-start" style={stagger(i)}>
              <TileLink
                item={item}
                label={item.title || 'Collection'}
                className="group flex w-28 flex-col items-center gap-3 rounded-2xl p-1 text-center outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-40"
              >
                <span
                  className="relative block aspect-square w-full overflow-hidden rounded-full ring-4 ring-transparent transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 group-hover:shadow-[0_18px_30px_-16px_rgba(0,0,0,0.45)]"
                  style={{ background: `linear-gradient(160deg, ${primary}, ${primary}aa)`, ['--tw-ring-color' as string]: `${primary}33` }}
                >
                  {item.image.trim() && <SafeImage src={item.image} alt="" sizes="160px" />}
                </span>
                <span className="text-base font-semibold leading-tight sm:text-lg" style={{ fontFamily: 'var(--sf-heading-font, var(--font-manrope))' }}>
                  {item.title}
                </span>
                {item.text.trim() && <span className="-mt-2 text-xs leading-snug text-muted-foreground">{item.text}</span>}
              </TileLink>
            </li>
          ))}
        </ul>
      ) : section.variant === 'panels' ? (
        <ul className={cn('grid grid-cols-1 gap-px overflow-hidden border bg-border', cols)} style={{ borderRadius: 'var(--radius)' }}>
          {items.map((item, i) => {
            // The second panel is in the brand colour; its background sits on the list item so the 1px gaps stay even.
            const accent = i === 1;
            const ink = accent ? readableTextOn(primary) : undefined;
            const label = item.buttonLabel.trim() || 'Shop now';
            return (
              <li key={i} className={cn('sf-rise', !accent && 'bg-card')} style={{ ...stagger(i), ...(accent ? { backgroundColor: primary, color: ink } : null) }}>
                <TileLink
                  item={item}
                  label={`${item.title || 'Collection'}: ${label}`}
                  className={cn(
                    'group flex h-full w-full items-center gap-4 p-6 text-left outline-none transition-colors duration-300 focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50 sm:p-7',
                    accent ? 'hover:bg-black/5' : 'hover:bg-muted',
                  )}
                >
                  <span className="flex h-full min-w-0 flex-1 flex-col">
                    <span className="text-sm font-semibold uppercase tracking-[0.16em]" style={{ fontFamily: 'var(--sf-heading-font, var(--font-manrope))' }}>
                      {item.title}
                    </span>
                    {item.text.trim() && <span className={cn('mt-1.5 text-sm leading-relaxed', accent ? 'opacity-85' : 'text-muted-foreground')}>{item.text}</span>}
                    <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em]">
                      {label}
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
                    </span>
                  </span>
                  {item.image.trim() && (
                    <span className="relative hidden h-20 w-16 shrink-0 overflow-hidden sm:block" style={{ borderRadius: 'calc(var(--radius) * 0.75)' }}>
                      <SafeImage src={item.image} alt="" sizes="64px" />
                    </span>
                  )}
                </TileLink>
              </li>
            );
          })}
        </ul>
      ) : (
        <ul className={cn('grid grid-cols-1 gap-3 sm:gap-4', cols)}>
          {items.map((item, i) => {
            const label = item.buttonLabel.trim() || 'Shop now';
            const hasImage = !!item.image.trim();
            return (
              <li key={i} className="sf-rise" style={stagger(i)}>
                <TileLink
                  item={item}
                  label={`${item.title || 'Collection'}: ${label}`}
                  className="group relative flex aspect-[4/5] w-full items-end overflow-hidden text-left rounded-(--radius) outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:aspect-[3/4]"
                >
                  {hasImage ? (
                    <span className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]">
                      <SafeImage src={item.image} alt="" sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 100vw" />
                    </span>
                  ) : (
                    <span className="absolute inset-0" style={{ background: `linear-gradient(160deg, ${primary}, ${primary}cc 55%, ${primary}88)` }} aria-hidden="true" />
                  )}
                  <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" aria-hidden="true" />
                  <span className="relative flex w-full flex-col gap-1 p-5 text-white sm:p-6">
                    <span className="text-2xl font-semibold leading-tight sm:text-3xl" style={{ fontFamily: 'var(--sf-heading-font, var(--font-manrope))' }}>
                      {item.title}
                    </span>
                    {item.text.trim() && <span className="text-sm leading-relaxed text-white/85">{item.text}</span>}
                    <span className="mt-3 inline-flex w-fit items-center gap-1.5 border-b border-white/60 pb-0.5 text-xs font-semibold uppercase tracking-[0.14em] transition-[gap,border-color] duration-300 group-hover:gap-2.5 group-hover:border-white">
                      {label}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </span>
                </TileLink>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
