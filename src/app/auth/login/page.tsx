'use client';

import { Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { authApi } from '@/lib/api/auth';
import { usersApi } from '@/lib/api/users';
import { useAuthStore } from '@/stores/auth.store';
import { mergeGuestCartIntoServer } from '@/lib/guest-cart-merge';
import { afterAuthPath } from '@/lib/auth-redirect';
import { handOffToStore, storeHostParam } from '@/lib/store-handoff';
import { loginSchema, type LoginFormValues } from '@/lib/validations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { getApiError } from '@/lib/utils';
import { Store, Eye, EyeOff, ShoppingBag, Users, MapPin } from 'lucide-react';

const features = [
  { icon: ShoppingBag, text: 'Shop from independent sellers, all in one place' },
  { icon: Users, text: 'Connect with sellers across Africa' },
  { icon: MapPin, text: 'Track every order, from checkout to delivery' },
];

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const searchParams = useSearchParams();
  const from = searchParams.get('from');
  // Sent here from a store's own domain to sign in: after signing in, go back there.
  const store = storeHostParam(searchParams.get('store'));
  const { setUser, isAuthenticated, user } = useAuthStore();
  const [handingOff, setHandingOff] = useState(false);
  const continueToStore = async () => {
    if (!store) return;
    setHandingOff(true);
    try {
      await handOffToStore(store, from);
    } catch (error) {
      setHandingOff(false);
      toast.error(getApiError(error, 'We couldn’t sign you in to that store. Please try again from the store.'));
    }
  };
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    // ?email= from an invite link: sign in with the address the invite was sent to.
    defaultValues: { email: searchParams.get('email') ?? '' },
  });

  const { mutate, isPending } = useMutation({
    mutationFn: authApi.login,
    onSuccess: async ({ token }) => {
      // SHF-15: the token only ever passes through here to establish the httpOnly cookie —
      // it's never held in JS state or localStorage. Every request after this authenticates
      // via that cookie alone.
      await fetch('/api/auth/set-cookie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const profile = await usersApi.me();
      setUser(profile);
      if (store) {
        await continueToStore();
        return;
      }
      await mergeGuestCartIntoServer();
      toast.success('Welcome back!');
      // A full page load, not a client-side navigation: it guarantees nothing from the previous account
      // (cached queries, component state) can carry over into the next session on this browser.
      // Back to where they were shopping (the store they were ordering from), never to a page they did not ask for.
      window.location.assign(afterAuthPath(from));
    },
    onError: (error) => toast.error(getApiError(error, 'Invalid email or password.')),
  });

  return (
    <div className="min-h-screen flex">
      {/* Left decorative panel */}
      <div className="hidden lg:flex flex-col w-[45%] p-12 text-white relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #091426 0%, #0058be 100%)' }}>
        {/* Background blobs */}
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
          <h2 className="text-3xl font-bold leading-tight mb-3">
            Africa&apos;s marketplace<br />for buyers
          </h2>
          <p className="text-white/70 text-base mb-10">
            Sign in to shop and track your orders.
          </p>

          <ul className="space-y-4">
            {features.map(({ icon: Icon, text }) => (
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
      <div className="flex-1 flex items-center justify-center px-4 py-12 bg-background">
        <div className="w-full max-w-sm">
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
            <h1 className="text-2xl font-bold text-foreground">Welcome back</h1>
            <p className="text-muted-foreground text-sm mt-1">
              {store ? <>Sign in with Shelflyd to continue shopping at <span className="font-medium text-foreground">{store}</span>.</> : 'Sign in to your account to continue.'}
            </p>
          </div>

          {store && isAuthenticated && (
            <div className="mb-6 rounded-xl border p-4">
              <p className="text-sm">
                You&apos;re signed in{user?.email ? <> as <span className="font-medium">{user.email}</span></> : null}.
              </p>
              <Button type="button" className="mt-3 h-10 w-full" disabled={handingOff} onClick={continueToStore}>
                {handingOff ? 'Taking you back…' : `Continue to ${store}`}
              </Button>
              <p className="mt-3 text-xs text-muted-foreground">Or sign in with a different account below.</p>
            </div>
          )}

          <form onSubmit={handleSubmit((d) => mutate(d))} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium">Email address</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                className="h-10"
                {...register('email')}
              />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-sm font-medium">Password</Label>
                <Link
                  href="/auth/forgot-password"
                  className="text-xs text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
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
              {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
            </div>

            <Button
              type="submit"
              className="w-full h-10 bg-primary text-primary-foreground hover:opacity-90 font-medium"
              disabled={isPending}
            >
              {isPending ? 'Signing in…' : 'Sign In'}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground mt-6">
            Don&apos;t have an account?{' '}
            <Link
              href={`/auth/register${registerQuery(from, store)}`}
              className="text-primary font-medium hover:underline"
            >
              Create one
            </Link>
          </p>
          <p className="text-center text-xs text-muted-foreground mt-3">
            Business owner or team member?{' '}
            <Link href="/dashboard/login" className="text-primary font-medium hover:underline">
              Sign in to your dashboard
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

/** Keeps where to go back to (and which store's domain asked) when switching to sign-up. */
function registerQuery(from: string | null, store: string | null): string {
  const q = new URLSearchParams();
  if (from) q.set('from', from);
  if (store) q.set('store', store);
  return q.size ? `?${q.toString()}` : '';
}
