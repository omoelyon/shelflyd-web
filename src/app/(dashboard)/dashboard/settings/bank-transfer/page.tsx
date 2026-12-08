'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { transfersApi, type BankTransferSettings } from '@/lib/api/transfers';
import PageHeader from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { getApiError } from '@/lib/utils';
import { WelcomeSteps, isWelcomeRun } from '@/components/features/dashboard/welcome-steps';


/** The account shoppers pay into when they choose bank transfer. Owner only. */
export default function BankTransferSettingsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['bank-transfer'], queryFn: transfersApi.settings });
  const [welcome] = useState(isWelcomeRun);
  return (
    <div className="max-w-xl space-y-6">
      <PageHeader title="Bank transfer" subtitle="Let shoppers pay straight into your account and upload their receipt. You confirm each one." />
      {welcome && (
        <WelcomeSteps
          current={2}
          text="Add the account customers should transfer to. They pay you directly and upload their receipt; you confirm once the money is in."
          skipHref="/dashboard?welcome=1"
        />
      )}
      {isLoading || !data ? <Skeleton className="h-72 rounded-2xl" /> : <SettingsForm initial={data} welcome={welcome} />}
    </div>
  );
}

function SettingsForm({ initial, welcome }: { initial: BankTransferSettings; welcome: boolean }) {
  const qc = useQueryClient();
  const router = useRouter();
  const [form, setForm] = useState<BankTransferSettings>({
    // A new seller setting up for the first time came here to take transfers: start with it switched on.
    enabled: initial.enabled || (welcome && !initial.accountNumber),
    bankName: initial.bankName ?? '',
    accountNumber: initial.accountNumber ?? '',
    accountName: initial.accountName ?? '',
    note: initial.note ?? '',
  });

  const save = useMutation({
    mutationFn: () => transfersApi.saveSettings(form),
    onSuccess: (s) => {
      qc.setQueryData(['bank-transfer'], s);
      qc.invalidateQueries({ queryKey: ['setup-status'] });
      toast.success(s.enabled ? 'Saved. Shoppers can now pay you by transfer.' : 'Saved.');
      if (welcome && s.enabled) router.push('/dashboard?welcome=1');
    },
    onError: (e) => toast.error(getApiError(e, 'Could not save.')),
  });

  const set = (k: keyof BankTransferSettings) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
        <form className="space-y-5 rounded-2xl bg-(--d-surface) p-5 shadow-card-md" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          <label className="flex items-center justify-between gap-4">
            <span>
              <span className="block text-sm font-semibold text-(--d-ink)">Accept bank transfers</span>
              <span className="block text-xs text-(--d-muted)">Shown at checkout next to online payment.</span>
            </span>
            <Switch checked={form.enabled} onCheckedChange={(v) => setForm((f) => ({ ...f, enabled: v }))} />
          </label>
          <div className="space-y-1.5">
            <Label htmlFor="bank">Bank</Label>
            <Input id="bank" value={form.bankName ?? ''} onChange={set('bankName')} placeholder="e.g. OPay, GTBank, Moniepoint" maxLength={60} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="number">Account number</Label>
            <Input id="number" inputMode="numeric" value={form.accountNumber ?? ''} onChange={set('accountNumber')} placeholder="10 digits" maxLength={10} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="name">Account name</Label>
            <Input id="name" value={form.accountName ?? ''} onChange={set('accountName')} placeholder="As it appears at your bank" maxLength={100} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="note">Note for shoppers (optional)</Label>
            <Input id="note" value={form.note ?? ''} onChange={set('note')} placeholder="e.g. Use your order reference as the narration" maxLength={200} />
          </div>
          <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            Only confirm a transfer once you see the money in your bank app. Receipts can be faked. Shelflyd doesn&apos;t take a fee on transfers.
          </p>
          <Button type="submit" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save'}</Button>
        </form>
  );
}
