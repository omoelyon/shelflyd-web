'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Check, Mail, ShieldCheck, Smartphone } from 'lucide-react';
import { verificationApi, type VerificationStatus, type VerifyChannel } from '@/lib/api/verification';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import IdentityCheck from '@/components/features/verify/identity-check';
import { identityApi } from '@/lib/api/verification';
import { getApiError } from '@/lib/utils';

/** Seller verification: a code to your email and phone, then (once ID checks are on) your BVN or NIN with a selfie. */
export default function VerifyPage() {
  const { data, isLoading } = useQuery({ queryKey: ['verification'], queryFn: verificationApi.status });
  const { data: identity } = useQuery({ queryKey: ['identity'], queryFn: identityApi.status });
  const idNeeded = !!identity?.available && identity.state !== 'VERIFIED';
  const done = data && data.emailVerified && (!data.phoneAvailable || data.phoneVerified) && !idNeeded;

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-(--d-ink) font-heading">Verify your account</h1>
        <p className="mt-1 text-sm text-(--d-muted)">
          A quick code to your email{data?.phoneAvailable ? ' and phone' : ''}. It shows customers and Shelflyd that a real person runs this store.
        </p>
      </div>

      {isLoading || !data ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : (
        <>
          {done && (
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-700">
              <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
              You&apos;re verified. <Link href="/dashboard" className="ml-auto font-semibold underline">Back to overview</Link>
            </div>
          )}
          <div className="divide-y divide-(--d-line) overflow-hidden rounded-2xl border border-(--d-line) bg-(--d-surface)">
            <ChannelRow channel="email" icon={Mail} label="Email" value={data.email} verified={data.emailVerified} />
            {data.phoneAvailable ? (
              <ChannelRow channel="phone" icon={Smartphone} label="Phone" value={data.phone ?? 'No phone number'} verified={data.phoneVerified} />
            ) : (
              <div className="flex items-center gap-4 px-5 py-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-(--d-muted-bg) text-(--d-faint)"><Smartphone className="h-5 w-5" aria-hidden="true" /></span>
                <div className="text-sm">
                  <p className="font-medium text-(--d-ink)">Phone</p>
                  <p className="text-(--d-muted)">Phone verification by SMS is coming soon.</p>
                </div>
              </div>
            )}
          </div>
          <IdentityCheck />
          {!identity?.available && (
            <p className="text-xs text-(--d-faint)">
              Next, we&apos;ll ask for your BVN or NIN so you can be paid. We only keep the result of the check, never the number itself.
            </p>
          )}
        </>
      )}
    </div>
  );
}

function ChannelRow({ channel, icon: Icon, label, value, verified }: { channel: VerifyChannel; icon: typeof Mail; label: string; value: string; verified: boolean }) {
  const qc = useQueryClient();
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const update = (s: VerificationStatus) => {
    qc.setQueryData(['verification'], s);
    qc.invalidateQueries({ queryKey: ['setup-status'] });
  };
  const send = useMutation({
    mutationFn: () => verificationApi.send(channel),
    onSuccess: (s) => {
      update(s);
      setSent(true);
      toast.success(channel === 'email' ? 'Code sent. Check your inbox (and spam).' : 'Code sent by SMS.');
    },
    onError: (e) => toast.error(getApiError(e, 'Could not send the code.')),
  });
  const confirm = useMutation({
    mutationFn: () => verificationApi.confirm(channel, code),
    onSuccess: (s) => {
      update(s);
      toast.success(`${label} confirmed`);
    },
    onError: (e) => toast.error(getApiError(e, 'That code didn’t work.')),
  });

  return (
    <div className="px-5 py-4">
      <div className="flex items-center gap-4">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${verified ? 'bg-emerald-50 text-emerald-600' : 'bg-(--d-accent-soft) text-(--d-accent)'}`}>
          {verified ? <Check className="h-5 w-5" aria-hidden="true" /> : <Icon className="h-5 w-5" aria-hidden="true" />}
        </span>
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-medium text-(--d-ink)">{label}</p>
          <p className="truncate font-mono text-xs text-(--d-muted)">{value}</p>
        </div>
        {verified ? (
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">Verified</span>
        ) : (
          <Button size="sm" variant={sent ? 'outline' : 'default'} disabled={send.isPending} onClick={() => send.mutate()}>
            {send.isPending ? 'Sending…' : sent ? 'Send again' : 'Send code'}
          </Button>
        )}
      </div>
      {!verified && sent && (
        <form className="mt-4 flex gap-2 sm:pl-14" onSubmit={(e) => { e.preventDefault(); confirm.mutate(); }}>
          <Input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="6-digit code"
            aria-label={`Code sent to your ${label.toLowerCase()}`}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            className="max-w-[10rem] font-mono tracking-[0.3em]"
          />
          <Button type="submit" disabled={code.length !== 6 || confirm.isPending}>{confirm.isPending ? 'Checking…' : 'Confirm'}</Button>
        </form>
      )}
    </div>
  );
}
