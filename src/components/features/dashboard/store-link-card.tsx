'use client';

import Link from 'next/link';
import { Copy, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { storefrontUrl } from '@/lib/storefront/url';

export function StoreLinkCardSkeleton() {
  return <Skeleton className="h-28 rounded-2xl" />;
}

/** The public link a seller shares with customers, with copy and open actions. */
export default function StoreLinkCard({ slug }: { slug: string }) {
  // Rendered only once the business has loaded in the browser, so the address can be worked out here:
  // https://acme.shelflyd.shop in production, this site's /storefront/acme path locally.
  const url = storefrontUrl(slug);
  const shown = url.replace(/^https?:\/\//, '');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied');
    } catch {
      toast.error("Couldn't copy the link. Select it and copy manually.");
    }
  };

  return (
    <section aria-labelledby="store-link-heading" className="bg-(--d-surface) rounded-2xl shadow-card-md p-5">
      <h2 id="store-link-heading" className="text-xs font-semibold text-(--d-muted) uppercase tracking-wider">
        Your store link
      </h2>
      <div className="mt-2 flex items-center gap-2 rounded-xl bg-(--d-muted-bg) px-3 py-2.5">
        <p className="flex-1 min-w-0 truncate text-sm font-medium text-(--d-ink)">
          {shown}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={copy}
          aria-label="Copy store link"
          className="shrink-0"
        >
          <Copy className="h-4 w-4" />
        </Button>
      </div>
      <Link
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'mt-3 h-8 gap-1.5 text-xs')}
      >
        <ExternalLink className="h-3.5 w-3.5" />
        View store
      </Link>
    </section>
  );
}
