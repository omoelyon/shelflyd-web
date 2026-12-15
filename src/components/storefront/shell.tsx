'use client';

import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { themeCssVars } from '@/lib/storefront/design';
import dynamic from 'next/dynamic';
import StoreAssistant from './assistant/store-assistant';
import StorefrontFooter from './footer';
import StorefrontHeader from './header';
import { exitPreview, useStorefront } from './storefront-context';
import { useApplyDesignTheme } from './use-apply-design-theme';

// Separate downloads, fetched after the page is up and only for stores that use them: the slide-in cart (with its
// lines, set tools and sheet) and the promo popup (with its dialog). Neither is needed to show the page.
const CartDrawer = dynamic(() => import('./cart-drawer'), { ssr: false });
const PromoPopup = dynamic(() => import('./promo-popup'), { ssr: false });

interface ShellProps {
  totalItems: number;
  isAuthenticated: boolean;
  children: ReactNode;
}

/**
 * The frame around every storefront page: the themed header and footer. The live site applies the theme to the
 * whole document (so dialogs match); the editor preview (`preview`) scopes it to this frame so it doesn't restyle
 * the dashboard around it.
 */
export default function StorefrontShell({ totalItems, isAuthenticated, children }: ShellProps) {
  const { slug, info, design, preview, previewing } = useStorefront();
  useApplyDesignTheme(design, !!info && !preview);

  // A private draft preview must never be indexed, even if someone posts the link.
  useEffect(() => {
    if (!previewing) return;
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [previewing]);

  // Also on the live site: the store's colours, radius and fonts are then in the server's HTML, so the page doesn't
  // first paint in Shelflyd's defaults and switch once JavaScript runs. (The hook above still sets them on <html>
  // too, for dialogs and sheets that render outside this frame.)
  const scoped = preview || info ? (themeCssVars(design.theme) as CSSProperties) : undefined;
  return (
    <div
      className="sf-root min-h-screen flex flex-col bg-(color:--sf-bg) text-foreground"
      style={{ fontFamily: 'var(--sf-body-font, var(--font-inter))', ...scoped }}
    >
      <style>{`.sf-root h1,.sf-root h2,.sf-root h3{font-family:var(--sf-heading-font,var(--font-manrope))}`}</style>
      {previewing && (
        <div role="status" className="relative z-[60] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-amber-100 px-4 py-2 text-center text-xs text-amber-950">
          <span>Draft preview. Only people with this link can see it; shoppers still see the published store.</span>
          <button type="button" onClick={() => exitPreview(slug)} className="rounded-md border border-amber-900/30 bg-white/70 px-2 py-0.5 font-medium hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-900">
            Exit preview
          </button>
        </div>
      )}
      <StorefrontHeader totalItems={totalItems} isAuthenticated={isAuthenticated} />
      <main className="flex-1">{children}</main>
      <StorefrontFooter />
      {design.pages.cart.style === 'drawer' && !preview && <CartDrawer />}
      <StoreAssistant />
      {(design.promo.enabled || preview) && <PromoPopup />}
    </div>
  );
}
