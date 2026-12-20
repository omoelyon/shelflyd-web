'use client';

import { useForm, useWatch } from 'react-hook-form';
import { CharCount } from '@/components/ui/char-count';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { businessesApi } from '@/lib/api/businesses';
import { registerBusinessSchema, BUSINESS_DESCRIPTION_MAX, type RegisterBusinessFormValues } from '@/lib/validations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { getApiError } from '@/lib/utils';
import { safeReturnPath } from '@/lib/auth-redirect';
import { APP_DOMAIN, STOREFRONT_DOMAIN, adminUrl, appUrl } from '@/lib/storefront/url';
import { useAuthStore } from '@/stores/auth.store';
import { Store } from 'lucide-react';
import { usePlatformFeatures } from '@/lib/features';

export default function RegisterBusinessPage() {
  const router = useRouter();
  const qc = useQueryClient();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<RegisterBusinessFormValues>({
    resolver: zodResolver(registerBusinessSchema),
  });
  const description = useWatch({ control, name: 'description' });

  const { data: platform } = usePlatformFeatures();
  const { mutate, isPending } = useMutation({
    mutationFn: businessesApi.register,
    onSuccess: (business) => {
      qc.setQueryData(['business-profile'], business);
      qc.setQueryData(['business-settings'], business);
      // Sent here on the way somewhere (an event application): carry on there.
      const next = safeReturnPath(new URLSearchParams(window.location.search).get('next'));
      if (next && next.startsWith('/dashboard/')) {
        toast.success('Your store is ready. Now finish your application.');
        router.push(next);
        return;
      }
      // Straight on to what makes the store sellable: a product, then a way to be paid. Branding can wait.
      toast.success('Your store is ready. Now add your first product.');
      router.push('/dashboard/products/new?welcome=1');
    },
    onError: (error) => toast.error(getApiError(error, 'Failed to register business.')),
  });

  if (platform?.features.SELLER_SIGNUPS === false) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center">
        <Store className="mx-auto h-8 w-8 text-muted-foreground" />
        <h1 className="mt-3 text-xl font-bold">New shops are paused for now</h1>
        <p className="mt-1 text-sm text-muted-foreground">We&apos;re not opening new shops at the moment. Please check back a little later.</p>
        <MarketplaceLink className="mt-5 inline-block text-sm font-semibold underline">Browse the marketplace</MarketplaceLink>
        <SignedInAs />
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto py-10">
      <div className="flex items-center gap-3 mb-6">
        <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center">
          <Store className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Register Your Business</h1>
          <p className="text-sm text-muted-foreground">Start selling on Shelflyd</p>
        </div>
      </div>

      <SignedInAs />

      <Card>
        <CardHeader>
          <CardTitle>Business Details</CardTitle>
          <CardDescription>
            Tell us about your business — you can start selling right away.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit((d) => mutate(d))} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="name">Business Name *</Label>
              <Input id="name" placeholder="Green Harvest Farms" {...register('name')} />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-1">
              <Label htmlFor="slug">Storefront URL slug *</Label>
              <div className="flex items-center gap-1">
                <Input
                  id="slug"
                  placeholder="my-farm"
                  {...register('slug')}
                  className="flex-1"
                />
                <span className="text-muted-foreground text-sm">.{STOREFRONT_DOMAIN}</span>
              </div>
              <p className="text-xs text-muted-foreground">Lowercase letters, numbers, and hyphens only. This is your store&apos;s public address.</p>
              {errors.slug && <p className="text-xs text-destructive">{errors.slug.message}</p>}
            </div>

            <div className="space-y-1">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Tell customers what your business is about..."
                rows={4}
                aria-invalid={!!errors.description}
                {...register('description')}
              />
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs text-destructive">{errors.description?.message}</p>
                <CharCount value={description} max={BUSINESS_DESCRIPTION_MAX} className="shrink-0" />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full bg-primary text-primary-foreground hover:opacity-90"
              disabled={isPending}
            >
              {isPending ? 'Registering...' : 'Register Business'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className="text-center text-sm text-muted-foreground mt-6">
        Just here to shop?{' '}
        <MarketplaceLink className="text-primary font-medium hover:underline">Browse the marketplace instead</MarketplaceLink>
      </p>
    </div>
  );
}

/**
 * The marketplace's home page. A plain "/" doesn't work here: on app.shelflyd.com it means the dashboard, which sends
 * someone without a store straight back to this page. appUrl() picks shelflyd.com in production and "/" locally.
 */
function MarketplaceLink({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <a
      href={`https://${APP_DOMAIN}/`}
      className={className}
      onClick={(e) => {
        e.preventDefault();
        window.location.assign(appUrl('/'));
      }}
    >
      {children}
    </a>
  );
}

/**
 * Which account this is, so someone who landed here by surprise (signed in with a different email from the one their
 * store is under, or with a Shelflyd admin account) can tell and switch, instead of making a second store.
 */
function SignedInAs() {
  const user = useAuthStore((s) => s.user);
  if (!user) return null;
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ');

  const signOut = async () => {
    await fetch('/api/auth/clear-cookie', { method: 'POST' });
    useAuthStore.getState().logout();
    // Full page load so nothing from this account stays in memory for the next one.
    window.location.assign('/dashboard/login');
  };

  return (
    <div className="my-5 rounded-xl border bg-muted/40 p-4 text-sm">
      <p>
        You&apos;re signed in as <span className="font-semibold">{name ? `${name} (${user.email})` : user.email}</span>, and this account doesn&apos;t
        have a store yet.
      </p>
      {user.admin ? (
        <p className="mt-1 text-muted-foreground">
          This is a Shelflyd admin account. Admin accounts manage the platform rather than a store.{' '}
          <a href={adminUrl()} className="font-semibold text-primary hover:underline">
            Go to the admin
          </a>
        </p>
      ) : (
        <p className="mt-1 text-muted-foreground">If you already have a store, it&apos;s under a different email. Sign out and sign in with that one.</p>
      )}
      <p className="mt-1 text-muted-foreground">
        Every dashboard page, settings included, belongs to a store, so with this account they all bring you back here.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button type="button" variant="outline" size="sm" onClick={signOut}>
          Sign out and use another account
        </Button>
        {/* Rendered only in the browser (the user is known there), so appUrl can read the address. */}
        <a href={appUrl('/account')} className="font-semibold text-primary hover:underline">
          Your account and orders
        </a>
      </div>
    </div>
  );
}
