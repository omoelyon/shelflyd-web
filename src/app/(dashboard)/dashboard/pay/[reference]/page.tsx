'use client';

import { use, useRef, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, Copy, FileText, Landmark, Upload, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { platformPaymentsApi } from '@/lib/api/platform-payments';
import { uploadsApi } from '@/lib/api/uploads';
import PageHeader from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getApiError } from '@/lib/utils';

const RECEIPT_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf'];

/** Paying Shelflyd by bank transfer: the company account, the amount, then the receipt. An admin confirms. */
export default function PlatformPayPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = use(params);
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const { data, isLoading, error } = useQuery({
    queryKey: ['platform-payment', reference],
    queryFn: () => platformPaymentsApi.view(reference),
    refetchInterval: (q) => (q.state.data?.status === 'AWAITING_CONFIRMATION' ? 30_000 : false),
  });
  const submit = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('Choose your receipt first');
      return platformPaymentsApi.submitReceipt(reference, await uploadsApi.uploadFile(file));
    },
    onSuccess: (v) => {
      qc.setQueryData(['platform-payment', reference], v);
      toast.success('Receipt sent. We’ll confirm it shortly.');
    },
    onError: (e) => toast.error(getApiError(e, 'Could not send your receipt.')),
  });
  const pick = (f: File | null) => {
    if (!f) return;
    if (!RECEIPT_TYPES.includes(f.type)) return toast.error('Upload a photo (PNG or JPG) or a PDF of the receipt.');
    if (f.size > 10 * 1024 * 1024) return toast.error('The receipt can be up to 10 MB.');
    setFile(f);
    setPreview(f.type.startsWith('image/') ? URL.createObjectURL(f) : null);
  };
  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${what} copied`);
    } catch {
      toast.error('Copy failed: select it and copy instead.');
    }
  };

  if (isLoading) return <Skeleton className="h-96 max-w-xl rounded-2xl" />;
  if (error || !data) return <p className="text-sm text-(--d-muted)">We couldn&apos;t find this payment.</p>;
  const amount = `₦${Number(data.amount).toLocaleString()}`;

  const status = {
    AWAITING_CONFIRMATION: { icon: <Clock className="h-8 w-8 text-amber-600" />, tone: 'bg-amber-100', title: 'Receipt received',
      text: `We're checking our account for your ${amount}. Once it's confirmed, ${data.description} goes ahead. We'll email you.` },
    CONFIRMED: { icon: <CheckCircle2 className="h-8 w-8 text-emerald-600" />, tone: 'bg-emerald-100', title: 'Payment confirmed',
      text: `Thanks. Your payment for ${data.description} is confirmed.` },
    REJECTED: { icon: <XCircle className="h-8 w-8 text-red-600" />, tone: 'bg-red-100', title: 'We couldn’t confirm this payment',
      text: data.rejectionReason ?? 'We couldn’t find this transfer in our account.' },
  }[data.status as 'AWAITING_CONFIRMATION' | 'CONFIRMED' | 'REJECTED'];

  return (
    <div className="max-w-xl space-y-5">
      <PageHeader title="Pay Shelflyd by bank transfer" subtitle={data.description} />
      {status ? (
        <div className="space-y-4 rounded-2xl bg-(--d-surface) p-8 text-center shadow-card-md">
          <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${status.tone}`}>{status.icon}</div>
          <h2 className="text-lg font-bold text-(--d-ink)">{status.title}</h2>
          <p className="text-sm text-(--d-muted)">{status.text}</p>
          <Link href={data.backTo} className="inline-block text-sm font-semibold text-(--d-accent) hover:underline">Back</Link>
        </div>
      ) : (
        <>
          <div className="space-y-4 rounded-2xl bg-(--d-surface) p-5 shadow-card-md">
            <div className="flex items-center gap-2 text-sm font-semibold text-(--d-ink)"><Landmark className="h-4 w-4" /> Transfer to Shelflyd</div>
            <div className="rounded-xl bg-(--d-muted-bg) p-4">
              <p className="text-xs uppercase tracking-wide text-(--d-muted)">Amount</p>
              <div className="flex items-center justify-between gap-3">
                <p className="text-2xl font-bold tabular-nums text-(--d-ink)">{amount}</p>
                <Button variant="outline" size="sm" onClick={() => copy(String(data.amount), 'Amount')}><Copy className="mr-1.5 h-3.5 w-3.5" /> Copy</Button>
              </div>
              <dl className="mt-4 space-y-2 text-sm">
                {([['Bank', data.bankName, false], ['Account number', data.accountNumber, true], ['Account name', data.accountName, false], ['Narration', data.reference, true]] as const).map(([label, value, copyable]) => (
                  <div key={label} className="flex items-center justify-between gap-3">
                    <dt className="text-(--d-muted)">{label}</dt>
                    <dd className={`flex items-center gap-2 text-right font-semibold text-(--d-ink) ${copyable ? 'font-mono tabular-nums' : ''}`}>
                      {value}
                      {copyable && (
                        <button type="button" aria-label={`Copy ${label.toLowerCase()}`} onClick={() => copy(value, label)} className="text-(--d-muted) hover:text-(--d-ink)">
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <p className="text-xs text-(--d-muted)">Pay exactly {amount}, use the reference as the narration, then upload the receipt below.</p>
          </div>
          <div className="space-y-4 rounded-2xl bg-(--d-surface) p-5 shadow-card-md">
            <p className="text-sm font-semibold text-(--d-ink)">Upload your receipt</p>
            <input ref={input} type="file" accept={RECEIPT_TYPES.join(',')} className="hidden" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
            <button type="button" onClick={() => input.current?.click()}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-(--d-line-strong) p-6 text-center text-sm text-(--d-muted) hover:border-(--d-faint)">
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="Your receipt" className="max-h-56 rounded-lg object-contain" />
              ) : file ? (
                <><FileText className="h-8 w-8" /> {file.name}</>
              ) : (
                <><Upload className="h-6 w-6" /> Choose a screenshot or PDF of the receipt</>
              )}
            </button>
            <Button className="h-11 w-full" disabled={!file || submit.isPending} onClick={() => submit.mutate()}>
              {submit.isPending ? 'Sending…' : "I've paid. Send receipt"}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
