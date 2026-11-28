'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Store } from 'lucide-react';
import { cn } from '@/lib/utils';
import { readableTextOn } from '@/lib/storefront/design';
import { SfLink } from './sf-link';
import { useNavPages, useStorefront } from './storefront-context';

/** The footer always carries "Powered by Shelflyd"; a design can restyle it but never remove it. */
export default function StorefrontFooter() {
  const { slug, info, design, preview } = useStorefront();
  const navPages = useNavPages();
  const light = design.footer.variant === 'light';
  const primary = design.theme.primary;
  const logo = info?.logo;
  const fallbackLogo = info
    ? `https://ui-avatars.com/api/?name=${encodeURIComponent(info.name)}&background=${primary.replace('#', '')}&color=fff&size=256&bold=true&format=png`
    : null;
  return (
    <footer className={cn('mt-auto', light ? 'border-t border-(color:--sf-line) bg-(color:--sf-surface)' : 'bg-(color:--sf-footer)')}>
      <div className="max-w-7xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          {logo || fallbackLogo ? (
            <Image src={logo ?? fallbackLogo!} alt={info?.name ?? ''} width={28} height={28} className="rounded-md object-cover" unoptimized />
          ) : (
            <div className="h-7 w-7 rounded-md flex items-center justify-center" style={{ backgroundColor: primary }}>
              <Store className="h-4 w-4" style={{ color: readableTextOn(primary) }} />
            </div>
          )}
          <span
            className={cn('font-bold text-sm', light ? 'text-(color:--sf-ink)' : 'text-white')}
            style={{ fontFamily: 'var(--sf-heading-font, var(--font-manrope))' }}
          >
            {info?.name ?? slug}
          </span>
        </div>
        {navPages.length > 0 && (
          <nav aria-label="Footer pages">
            <ul className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
              {navPages.map((l) => (
                <li key={l.key}>
                  <SfLink
                    href={l.href}
                    className={cn(
                      'text-xs font-medium outline-none transition-colors focus-visible:underline',
                      light ? 'text-(color:--sf-ink-muted) hover:text-(color:--sf-ink)' : 'text-slate-400 hover:text-white',
                    )}
                  >
                    {l.label}
                  </SfLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <p className={cn('text-xs', light ? 'text-(color:--sf-ink-muted)' : 'text-slate-500')}>
          Powered by{' '}
          <Link
            href="/"
            onClick={(e) => preview && e.preventDefault()}
            className={cn('transition-colors font-medium', light ? 'text-(color:--sf-ink) hover:opacity-80' : 'text-slate-400 hover:text-white')}
          >
            Shelflyd
          </Link>
        </p>
      </div>
    </footer>
  );
}
