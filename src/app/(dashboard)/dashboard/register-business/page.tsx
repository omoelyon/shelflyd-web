'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { businessesApi } from '@/lib/api/businesses';
import { registerBusinessSchema, type RegisterBusinessFormValues } from '@/lib/validations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { getApiError } from '@/lib/utils';
import { safeReturnPath } from '@/lib/auth-redirect';
import { STOREFRONT_DOMAIN } from '@/lib/storefront/url';
import { Store } from 'lucide-react';
import { usePlatformFeatures } from '@/lib/features';
import Link from 'next/link';

export default function RegisterBusinessPage() {
  const router = useRouter();
  const qc = useQueryClient();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterBusinessFormValues>({
    resolver: zodResolver(registerBusinessSchema),
  });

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
      toast.success('Business registered! Set up your brand.');
      router.push('/dashboard/settings');
    },
    onError: (error) => toast.error(getApiError(error, 'Failed to register business.')),
  });

  if (platform?.features.SELLER_SIGNUPS === false) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center">
        <Store className="mx-auto h-8 w-8 text-muted-foreground" />
        <h1 className="mt-3 text-xl font-bold">New shops are paused for now</h1>
        <p className="mt-1 text-sm text-muted-foreground">We&apos;re not opening new shops at the moment. Please check back a little later.</p>
        <Link href="/" className="mt-5 inline-block text-sm font-semibold underline">
          Browse the marketplace
        </Link>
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
                {...register('description')}
              />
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
        <Link href="/" className="text-primary font-medium hover:underline">
          Browse the marketplace instead
        </Link>
      </p>
    </div>
  );
}
