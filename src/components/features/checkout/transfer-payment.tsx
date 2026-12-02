'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, Copy, FileText, Landmark, Upload, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { transfersApi } from '@/lib/api/transfers';
import { uploadsApi } from '@/lib/api/uploads';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getApiError } from '@/lib/utils';

const RECEIPT_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf'];

/**
 * Paying a store by bank transfer: the store's account and the exact amount, then "I've paid" with a
 * photo or PDF of the receipt. Afterwards it shows where things stand until the store confirms.
 */
export default function TransferPayment({ reference, storeHome }: { reference: string; storeHome: string }) {
  const qc = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['transfer', reference],
    queryFn: () => transfersApi.view(reference),
    enabled: !!reference,
    // While the store decides, check now and then so the page updates by itself.
    refetchInterval: (q) => (q.state.data?.status === 'awaiting_confirmation' ? 20_000 : false),
  });

  const submit = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('Choose your receipt first');
      const url = await uploadsApi.uploadFile(file);
      return transfersApi.submitReceipt(reference, url);
    },
    onSuccess: (view) => {
      qc.setQueryData(['transfer', reference], view);
      qc.invalidateQueries({ queryKey: ['carts'] });
      toast.success('Receipt sent to the store');
    },
    onError: (e) => toast.error(getApiError(e, 'Could not send your receipt. Please try again.')),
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

  if (isLoading) return <Skeleton className="h-96 rounded-2xl" />;
  if (error || !data) {
    return <p className="text-sm text-muted-foreground">We couldn&apos;t find this payment. Sign in with the account you checked out with.</p>;
  }

  const amount = `₦${Number(data.amount).toLocaleString()}`;

  if (data.status === 'paid') {
    return (
      <Status icon={<CheckCircle2 className="h-9 w-9 text-emerald-600" />} tone="bg-emerald-100" title="Payment confirmed"
        text={`${data.storeName} confirmed your transfer. Your order is on its way through.`}>
        {data.orderId && <Link href={`/account/orders/${data.orderId}`} className="text-sm font-semibold underline">View your order</Link>}
      </Status>
    );
  }
  if (data.status === 'awaiting_confirmation') {
    return (
      <Status icon={<Clock className="h-9 w-9 text-amber-600" />} tone="bg-amber-100" title={`Waiting for ${data.storeName} to confirm`}
        text={`We've sent your receipt for ${amount}. Once the store sees the money in its account, your order goes ahead. We'll email you.`}>
        <p className="font-mono text-xs text-muted-foreground">Reference: {data.reference}</p>
        <Link href={storeHome} className="text-sm font-semibold underline">Keep shopping</Link>
      </Status>
    );
  }
  if (data.status === 'rejected') {
    return (
      <Status icon={<XCircle className="h-9 w-9 text-red-600" />} tone="bg-red-100" title="The store couldn't confirm your transfer"
        text={data.rejectionReason ?? 'The store couldn’t find this transfer in its account.'}>
        <p className="text-sm text-muted-foreground">Your cart is back as it was. If you did pay, contact the store with your bank receipt.</p>
        <Link href={storeHome} className="text-sm font-semibold underline">Back to the store</Link>
      </Status>
    );
  }

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold"><Landmark className="h-4 w-4" aria-hidden="true" /> Transfer to {data.storeName}</div>
          <div className="rounded-xl bg-[color:var(--sf-accent-soft,#f1f5f9)] p-4">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Amount</p>
            <div className="flex items-center justify-between gap-3">
              <p className="text-2xl font-bold tabular-nums">{amount}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => copy(String(data.amount), 'Amount')}>
                <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy
              </Button>
            </div>
            <dl className="mt-4 space-y-2 text-sm">
              <Row label="Bank" value={data.bankName} />
              <Row label="Account number" value={data.accountNumber} mono onCopy={() => data.accountNumber && copy(data.accountNumber, 'Account number')} />
              <Row label="Account name" value={data.accountName} />
              <Row label="Narration" value={data.reference} mono onCopy={() => copy(data.reference, 'Reference')} />
            </dl>
          </div>
          {data.note && <p className="text-sm text-muted-foreground">{data.note}</p>}
          <p className="text-xs text-muted-foreground">
            Pay exactly {amount} to this account, then upload the receipt below. The store checks its bank before your order goes ahead.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-5">
          <p className="text-sm font-semibold">Upload your receipt</p>
          <input ref={fileInput} type="file" accept={RECEIPT_TYPES.join(',')} className="hidden"
            onChange={(e) => pick(e.target.files?.[0] ?? null)} />
          <button type="button" onClick={() => fileInput.current?.click()}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center text-sm text-muted-foreground hover:border-muted-foreground">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Your receipt" className="max-h-56 rounded-lg object-contain" />
            ) : file ? (
              <><FileText className="h-8 w-8" aria-hidden="true" /> {file.name}</>
            ) : (
              <><Upload className="h-6 w-6" aria-hidden="true" /> Tap to choose a screenshot or PDF of the receipt</>
            )}
          </button>
          <Button type="button" className="h-11 w-full" disabled={!file || submit.isPending} onClick={() => submit.mutate()}>
            {submit.isPending ? 'Sending…' : "I've paid. Send receipt"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value, mono, onCopy }: { label: string; value: string | null; mono?: boolean; onCopy?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={`flex items-center gap-2 text-right font-semibold ${mono ? 'font-mono tabular-nums' : ''}`}>
        {value ?? '—'}
        {onCopy && value && (
          <button type="button" onClick={onCopy} aria-label={`Copy ${label.toLowerCase()}`} className="text-muted-foreground hover:text-foreground">
            <Copy className="h-3.5 w-3.5" />
          </button>
        )}
      </dd>
    </div>
  );
}

function Status({ icon, tone, title, text, children }: { icon: React.ReactNode; tone: string; title: string; text: string; children?: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="space-y-4 p-8 text-center">
        <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${tone}`}>{icon}</div>
        <h2 className="text-xl font-bold">{title}</h2>
        <p className="text-sm text-muted-foreground">{text}</p>
        <div className="flex flex-col items-center gap-2">{children}</div>
      </CardContent>
    </Card>
  );
}
