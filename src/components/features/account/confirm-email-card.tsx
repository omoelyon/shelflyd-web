'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MailCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { verificationApi } from '@/lib/api/verification';
import { getApiError } from '@/lib/utils';

/** For accounts whose email isn't confirmed yet (older accounts, or a code that couldn't be sent at signup). */
export default function ConfirmEmailCard({ email }: { email: string }) {
  const qc = useQueryClient();
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const send = useMutation({
    mutationFn: () => verificationApi.send('email'),
    onSuccess: () => { setSent(true); setError(null); toast.success(`We sent a code to ${email}.`); },
    onError: (e) => setError(getApiError(e, 'We couldn’t send the code right now.')),
  });
  const confirm = useMutation({
    mutationFn: () => verificationApi.confirm('email', code.trim()),
    onSuccess: () => { toast.success('Email confirmed.'); qc.invalidateQueries({ queryKey: ['me'] }); },
    onError: (e) => setError(getApiError(e, 'That code isn’t right. Check it and try again.')),
  });
  return (
    <section className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
      <div className="flex items-start gap-3">
        <MailCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <h2 className="font-semibold">Confirm your email</h2>
          <p className="text-sm">So receipts, order updates and measurements tailors save for you reach {email}.</p>
        </div>
      </div>
      {sent ? (
        <form onSubmit={(e) => { e.preventDefault(); if (code.trim().length === 6) confirm.mutate(); }} className="flex flex-wrap gap-2">
          <Input value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(null); }} aria-label="6-digit code"
            inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" className="h-10 w-40 bg-background tabular-nums tracking-widest" />
          <Button type="submit" className="h-10" disabled={confirm.isPending || code.trim().length !== 6}>{confirm.isPending ? 'Confirming…' : 'Confirm'}</Button>
          <Button type="button" variant="ghost" className="h-10" disabled={send.isPending} onClick={() => send.mutate()}>Send a new code</Button>
        </form>
      ) : (
        <Button type="button" className="h-10" disabled={send.isPending} onClick={() => send.mutate()}>{send.isPending ? 'Sending…' : 'Send me a code'}</Button>
      )}
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
    </section>
  );
}
