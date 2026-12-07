'use client';

import { Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { authApi } from '@/lib/api/auth';
import { usersApi } from '@/lib/api/users';
import { useAuthStore } from '@/stores/auth.store';
import { handOffToStore, storeHostParam } from '@/lib/store-handoff';
import { mergeGuestCartIntoServer } from '@/lib/guest-cart-merge';
import { afterAuthPath, safeReturnPath } from '@/lib/auth-redirect';
import { registerSchema, type RegisterFormValues } from '@/lib/validations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { getApiError } from '@/lib/utils';
import { dashboardUrl } from '@/lib/storefront/url';
import { Store, Eye, EyeOff, ShoppingBag, ShieldCheck, Truck, Landmark, Zap, Gift } from 'lucide-react';

// One account type underneath: anyone can open a store later. "Seller" only changes the copy and
// where they land afterwards, so a shopper never has to read a business sign-up form.
const COPY = {
  shopper: {
    panelTitle: <>Shop from independent<br />sellers, all in one place</>,
    panelBlurb: 'Create a free account to order, pay securely and track every delivery.',
    features: [
      { icon: ShoppingBag, text: 'Browse stores and order in a few taps' },
      { icon: ShieldCheck, text: 'Pay securely by card or bank transfer' },
      { icon: Truck, text: 'Track every order, from checkout to delivery' },
    ],
    title: 'Create your account',
    subtitle: 'It takes a minute, and it\u2019s free to shop.',
    submit: 'Create account',
    submitting: 'Creating account…',
  },
  seller: {
    panelTitle: <>Open your store<br />on Shelflyd</>,
    panelBlurb: 'Add your products, share your store link and get paid straight to your bank.',
    features: [
      { icon: Zap, text: 'Add your first product in one step' },
      { icon: Landmark, text: 'Payments go straight to your bank account' },
      { icon: Gift, text: 'Free to use, no monthly fee for now' },
    ],
    title: 'Create your seller account',
    subtitle: 'Step 1 of 2 \u2014 your details. Next, you\u2019ll set up your store.',
    submit: 'Continue',
    submitting: 'Creating account…',
  },
} as const;

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams.get('from');
  const seller = searchParams.get('as') === 'seller';
  const copy = COPY[seller ? 'seller' : 'shopper'];
  const { setUser } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    // ?email= from an invite link: the account must use the address the invite was sent to.
    defaultValues: { email: searchParams.get('email') ?? '' },
  });

  const suffixParams = new URLSearchParams();
  if (from) suffixParams.set('from', from);
  if (searchParams.get('store')) suffixParams.set('store', searchParams.get('store') as string);
  const suffix = suffixParams.size ? `?${suffixParams.toString()}` : '';

  // Sign them straight in after registering — no detour through a login screen. If that sign-in
  // step fails for any reason the account still exists, so fall back to the login page.
  const { mutate, isPending } = useMutation({
    mutationFn: async (values: RegisterFormValues) => {
      // Creating the account is agreeing to the Terms and Privacy Policy (linked under the button).
      await authApi.register({ ...values, privacyPolicy: true });
      try {
        const { token } = await authApi.login({ email: values.email, password: values.password });
        return { token, firstName: values.firstName };
      } catch {
        return { token: null, firstName: values.firstName };
      }
    },
    onSuccess: async ({ token, firstName }) => {
      if (!token) {
        toast.success('Account created! Please sign in.');
        router.push(`/auth/login${suffix}`);
        return;
      }
      await fetch('/api/auth/set-cookie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      setUser(await usersApi.me());
      const store = storeHostParam(searchParams.get('store'));
      if (store && !seller) {
        // Signed up from a store's own domain: go back there, signed in for that store.
        try {
          await handOffToStore(store, from);
          return;
        } catch {
          // fall through to the marketplace if the store can't be reached
        }
      }
      await mergeGuestCartIntoServer();
      toast.success(`Welcome to Shelflyd, ${firstName}!`);
      // Full page load, as on login: nothing from a previous session can carry over.
      const sellerNext = safeReturnPath(from);
      window.location.assign(seller
        ? dashboardUrl(sellerNext?.startsWith('/dashboard/') ? sellerNext : '/dashboard/register-business')
        : afterAuthPath(from));
    },
    onError: (error) => toast.error(getApiError(error, 'Registration failed.')),
  });

  return (
    <div className="min-h-screen flex">
      {/* Left decorative panel */}
      <div className="hidden lg:flex flex-col w-[42%] p-12 text-white relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #091426 0%, #0058be 100%)' }}>
        <div className="absolute -top-20 -left-20 h-64 w-64 rounded-full bg-white/5" />
        <div className="absolute top-1/3 -right-16 h-80 w-80 rounded-full bg-white/5" />
        <div className="absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-white/5" />

        <Link href="/" className="flex items-center gap-2.5 font-bold text-2xl relative z-10">
          <div className="h-9 w-9 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
            <Store className="h-5 w-5 text-white" />
          </div>
          Shelflyd
        </Link>

        <div className="mt-16 relative z-10">
          <h2 className="text-3xl font-bold leading-tight mb-3">{copy.panelTitle}</h2>
          <p className="text-white/70 text-base mb-10">{copy.panelBlurb}</p>

          <ul className="space-y-4">
            {copy.features.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                  <Icon className="h-4 w-4 text-white" />
                </div>
                <span className="text-sm text-white/85">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-auto relative z-10 text-sm text-white/50">
          © {new Date().getFullYear()} Shelflyd. All rights reserved.
        </p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center px-4 py-12 bg-background overflow-y-auto">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden text-center mb-8">
            <Link href="/" className="inline-flex items-center gap-2 text-primary font-bold text-2xl">
              <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
                <Store className="h-4.5 w-4.5 text-white" />
              </div>
              Shelflyd
            </Link>
          </div>

          <div className="mb-8">
            <h1 className="text-2xl font-bold text-foreground">{copy.title}</h1>
            <p className="text-muted-foreground text-sm mt-1">{copy.subtitle}</p>
          </div>

          <form onSubmit={handleSubmit((d) => mutate(d))} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="firstName" className="text-sm font-medium">First Name</Label>
                <Input id="firstName" placeholder="Adeola" className="h-10" {...register('firstName')} />
                {errors.firstName && (
                  <p className="text-xs text-destructive">{errors.firstName.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lastName" className="text-sm font-medium">Last Name</Label>
                <Input id="lastName" placeholder="Bello" className="h-10" {...register('lastName')} />
                {errors.lastName && (
                  <p className="text-xs text-destructive">{errors.lastName.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium">Email address</Label>
              <Input id="email" type="email" placeholder="you@example.com" className="h-10" {...register('email')} />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="phoneNumber" className="text-sm font-medium">Phone Number</Label>
              <Input id="phoneNumber" type="tel" inputMode="tel" autoComplete="tel" placeholder="08012345678" className="h-10" {...register('phoneNumber')} />
              {errors.phoneNumber ? (
                <p className="text-xs text-destructive">{errors.phoneNumber.message}</p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {seller ? 'So customers and couriers can reach you about orders.' : 'For delivery updates on your orders.'}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-sm font-medium">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="h-10 pr-10"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password ? (
                <p className="text-xs text-destructive">{errors.password.message}</p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  At least 8 characters, with upper and lower case letters, a number and a symbol.
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full h-10 bg-primary text-primary-foreground hover:opacity-90 font-medium"
              disabled={isPending}
            >
              {isPending ? copy.submitting : copy.submit}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              By creating an account you agree to our{' '}
              <Link href="/legal/terms" className="underline hover:text-foreground">Terms</Link>,{' '}
              <Link href="/legal/acceptable-use" className="underline hover:text-foreground">Acceptable Use Policy</Link> and{' '}
              <Link href="/legal/privacy" className="underline hover:text-foreground">Privacy Policy</Link>.
            </p>
          </form>

          <p className="text-center text-sm text-muted-foreground mt-6">
            Already have an account?{' '}
            <Link href={`/auth/login${suffix}`} className="text-primary font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
