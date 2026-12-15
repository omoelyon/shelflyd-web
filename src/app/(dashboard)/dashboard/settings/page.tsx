'use client';

import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { settingsApi } from '@/lib/api/settings';
import { useThemeStore } from '@/stores/theme.store';
import BrandIdentityForm from '@/components/features/settings/brand-identity-form';
import LogoUploader from '@/components/features/settings/logo-uploader';
import ThemeColorPicker from '@/components/features/settings/theme-color-picker';
import { Skeleton } from '@/components/ui/skeleton';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Store, MapPin, Landmark, CalendarClock, Paintbrush, Globe, FileText, Truck, Wallet, Sparkles, ChevronRight, Percent } from 'lucide-react';
import { useMyFeatures } from '@/lib/features';
import { useDomainState } from '@/components/features/domains/use-store-domain';
import Link from 'next/link';
import { useMyAccess } from '@/hooks/use-my-access';

export default function SettingsPage() {
  const loadFromBusiness = useThemeStore((s) => s.loadFromBusiness);
  const qc = useQueryClient();
  // The custom-domain card only appears where custom domains are switched on (production).
  const { data: domainState } = useDomainState();
  // Team members only see the settings their role covers; payouts, billing and AI credit stay with the owner.
  const { access, can, isOwner } = useMyAccess();
  const { features } = useMyFeatures();
  const canSettings = can('SETTINGS_MANAGE');

  const { data: business, isLoading, isError } = useQuery({
    queryKey: ['business-settings'],
    queryFn: settingsApi.getSettings,
  });

  useEffect(() => {
    if (business) loadFromBusiness(business);
  }, [business, loadFromBusiness]);

  // Auto-generate logo if missing
  const generateLogo = useMutation({
    mutationFn: settingsApi.generateLogo,
    onSuccess: (updated) => {
      qc.setQueryData(['business-settings'], updated);
      toast.success('Logo generated!');
    },
  });

  useEffect(() => {
    // Only for someone allowed to change the store's details (the logo is one of them).
    if (business && business.logo === null && canSettings && !generateLogo.isPending && !generateLogo.isSuccess) {
      generateLogo.mutate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id, business?.logo, canSettings]);

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-2xl">
        <Skeleton className="h-10 w-48" />
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)}
      </div>
    );
  }

  if (isError || !business) {
    return (
      <div className="text-center py-24 space-y-4">
        <Store className="h-14 w-14 text-muted-foreground mx-auto" />
        <p className="text-muted-foreground">No business found. Register one first.</p>
        <Link href="/dashboard" className={cn(buttonVariants(), 'bg-primary text-primary-foreground')}>
          Go to Dashboard
        </Link>
      </div>
    );
  }

  // Everything beyond the store's name, logo and colour lives on its own page: one short list of links.
  const links: { href: string; icon: typeof Store; title: string; text: string; show: boolean }[] = [
    { href: '/dashboard/storefront', icon: Paintbrush, title: 'Storefront design', text: 'Template, colours, fonts and sections', show: can('STOREFRONT_MANAGE') },
    { href: '/dashboard/settings/domain', icon: Globe, title: 'Custom domain', text: domainState?.domain ? `Live at ${domainState.domain}` : 'Your own web address, like shop.yourbrand.com', show: !!domainState?.enabled && can('DOMAIN_MANAGE') },
    { href: '/dashboard/settings/delivery', icon: Truck, title: 'Delivery areas', text: 'Where you deliver and what you charge', show: canSettings },
    { href: '/dashboard/settings/pickup', icon: MapPin, title: 'Pickup points', text: 'Places customers can collect orders', show: canSettings },
    { href: '/dashboard/settings/bank-transfer', icon: Landmark, title: 'Bank transfer', text: 'The account customers pay into', show: isOwner && features.BANK_TRANSFER !== false },
    { href: '/dashboard/settings/payout', icon: Wallet, title: 'Payout account', text: 'Where online payments are settled', show: isOwner && features.ONLINE_PAYMENTS !== false },
    { href: '/dashboard/settings/card-fees', icon: Percent, title: 'Card payment fees', text: 'Whether your customers or you pay the card fee', show: isOwner },
    { href: '/dashboard/settings/invoicing', icon: FileText, title: 'Invoicing and tax', text: 'Details shown on receipts and invoices', show: can('INVOICING_MANAGE') },
    { href: '/dashboard/settings/ai', icon: Sparkles, title: 'AI assistant and credit', text: 'Order by chat, Ask AI and your credit', show: isOwner },
    { href: '/dashboard/settings/subscription', icon: CalendarClock, title: 'Subscription', text: 'Your Shelflyd plan', show: isOwner },
  ];
  const visible = links.filter((l) => l.show);

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-(--d-ink) font-heading">Settings</h1>
        {access && !isOwner && (
          <p className="mt-1 text-sm text-(--d-muted)">
            {can('SETTINGS_MANAGE', 'STOREFRONT_MANAGE', 'INVOICING_MANAGE', 'DOMAIN_MANAGE')
              ? `You see the settings your role (${access.roleName}) covers. Payouts, billing and AI credit stay with the owner.`
              : `Your role (${access.roleName}) doesn't include any settings. Ask the business owner if you need to change something.`}
          </p>
        )}
      </div>

      {canSettings && (
        <section aria-labelledby="store-details" data-tour="store-details" className="divide-y divide-(--d-line) rounded-2xl border border-(--d-line) bg-(--d-surface)">
          <div className="p-5 sm:p-6">
            <h2 id="store-details" className="text-sm font-semibold text-(--d-ink)">Store details</h2>
            <p className="mb-4 text-xs text-(--d-muted)">Your business name and what you sell.</p>
            <BrandIdentityForm business={business} />
          </div>
          <div className="p-5 sm:p-6">
            <h2 className="mb-4 text-sm font-semibold text-(--d-ink)">Logo</h2>
            <LogoUploader business={business} />
          </div>
          <div className="p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-(--d-ink)">Brand colour</h2>
            <p className="mb-4 text-xs text-(--d-muted)">Used across your store and dashboard.</p>
            <ThemeColorPicker business={business} />
          </div>
        </section>
      )}

      {visible.length > 0 && (
        <nav aria-label="More settings" data-tour="settings-list">
          <ul className="divide-y divide-(--d-line) overflow-hidden rounded-2xl border border-(--d-line) bg-(--d-surface)">
            {visible.map(({ href, icon: Icon, title, text }) => (
              <li key={href}>
                <Link href={href} data-tour={`settings-${href.split('/').pop()}`} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-(--d-surface-2)">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-(--d-muted-bg) text-(--d-ink-3)">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-(--d-ink)">{title}</span>
                    <span className="block truncate text-xs text-(--d-muted)">{text}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-(--d-faint) transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
