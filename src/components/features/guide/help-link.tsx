'use client';

import { usePathname } from 'next/navigation';
import { BookOpen, CircleHelp, Compass } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useTour } from '@/components/features/tour/tour-provider';

/**
 * The guide page that explains the dashboard page you're on. Longest matching prefix wins, so
 * /dashboard/settings/payout finds "Get paid" before /dashboard/settings finds the settings overview.
 * Links are relative: on app.shelflyd.com and admin.shelflyd.com the proxy sends /guide/… on to shelflyd.com.
 */
const PAGE_HELP: Record<string, string> = {
  '/dashboard': '/guide/sellers/getting-started',
  '/dashboard/register-business': '/guide/sellers/getting-started',
  '/dashboard/verify': '/guide/sellers/verify-your-store',
  '/dashboard/products': '/guide/sellers/add-products',
  '/dashboard/inventory': '/guide/sellers/stock',
  '/dashboard/storefront': '/guide/sellers/your-website',
  '/dashboard/shop-builder': '/guide/sellers/build-with-ai',
  '/dashboard/orders': '/guide/sellers/orders',
  '/dashboard/payments': '/guide/sellers/earnings',
  '/dashboard/transfers': '/guide/sellers/confirm-transfers',
  '/dashboard/earnings': '/guide/sellers/earnings',
  '/dashboard/analytics': '/guide/sellers/earnings',
  '/dashboard/finance': '/guide/sellers/earnings',
  '/dashboard/events': '/guide/sellers/event-markets',
  '/dashboard/team': '/guide/sellers/team',
  '/dashboard/settings': '/guide/sellers/settings',
  '/dashboard/settings/payout': '/guide/sellers/get-paid',
  '/dashboard/settings/bank-transfer': '/guide/sellers/get-paid',
  '/dashboard/settings/card-fees': '/guide/sellers/get-paid',
  '/dashboard/settings/delivery': '/guide/sellers/delivery-and-pickup',
  '/dashboard/settings/pickup': '/guide/sellers/delivery-and-pickup',
  '/dashboard/settings/domain': '/guide/sellers/custom-domain',
  '/dashboard/settings/invoicing': '/guide/sellers/invoices-and-tax',
  '/dashboard/settings/ai': '/guide/sellers/ai-assistant',
  '/dashboard/settings/subscription': '/guide/sellers/settings',
  '/organiser': '/guide/organisers',
  '/admin': '/admin/guide',
};

export function helpFor(pathname: string): string {
  const match = Object.keys(PAGE_HELP)
    .filter((p) => pathname === p || pathname.startsWith(`${p}/`))
    .sort((a, b) => b.length - a.length)[0];
  return match ? PAGE_HELP[match] : '/guide';
}

/** "Help" in the dashboard, organiser and admin headers: replay this page's tour, or read the guide for it. */
export default function HelpLink({ className = '' }: { className?: string }) {
  const pathname = usePathname();
  const { tour, start } = useTour();
  const guide = helpFor(pathname);
  const sameSite = guide.startsWith('/admin');

  return (
    <DropdownMenu>
      <DropdownMenuTrigger data-tour="help" title="Help"
        className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-sm text-(--d-muted) hover:bg-(--d-muted-bg) hover:text-(--d-ink) ${className}`}>
        <CircleHelp className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">Help</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {tour && (
          <DropdownMenuItem onClick={start}>
            <Compass className="mr-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
            Show me around this page
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => (sameSite ? window.location.assign(guide) : window.open(guide, '_blank', 'noopener'))}>
          <BookOpen className="mr-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          Read the guide
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
