'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Check, ExternalLink, ImagePlus, Loader2, Paintbrush, Package, RefreshCw, Sparkles, Wand2, X } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import DesignThumbnail from '@/components/features/storefront-editor/design-thumbnail';
import { shopBuilderApi, type ShopBuild, type ShopBuildTier, type ShopBuilderOverview } from '@/lib/api/shop-builder';
import { storefrontDesignApi } from '@/lib/api/storefront-design';
import { uploadsApi } from '@/lib/api/uploads';
import { useMyBusiness } from '@/hooks/use-my-business';
import { useMyAccess } from '@/hooks/use-my-access';
import { TEMPLATES } from '@/lib/storefront/templates';
import { DEFAULT_PRIMARY } from '@/lib/storefront/design';
import { storefrontUrl } from '@/lib/storefront/url';
import { cn, getApiError } from '@/lib/utils';

const naira = (n: number) => `₦${Math.round(n).toLocaleString('en-NG')}`;
const SWATCHES = ['#16a34a', '#2f8a43', '#0058be', '#c2410c', '#7c3aed', '#be185d', '#b45309', '#1c1917'];

export default function ShopBuilderPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <ShopBuilder />
    </Suspense>
  );
}

/**
 * "Build my shop with AI". The owner fills a brief and pays a one-off fee; the AI adds their products (hidden) and writes
 * their chosen template as a draft. They review it, change anything themselves or ask the AI, then publish.
 */
function ShopBuilder() {
  const qc = useQueryClient();
  const router = useRouter();
  const params = useSearchParams();
  const { isOwner, access } = useMyAccess();
  const returnRef = params.get('reference') ?? params.get('trxref');

  const { data, isLoading } = useQuery({
    queryKey: ['shop-builder'],
    queryFn: shopBuilderApi.overview,
    // While the AI works, check in every few seconds to show how far it has got.
    refetchInterval: (q) => (q.state.data?.current && ['PAID', 'BUILDING'].includes(q.state.data.current.status) ? 3000 : false),
  });

  // Back from Paystack: confirm the payment (the build starts as soon as it is confirmed).
  const settled = useRef(false);
  useEffect(() => {
    if (!returnRef || settled.current) return;
    settled.current = true;
    shopBuilderApi
      .verify(returnRef)
      .then((b) => {
        if (b.status === 'PAYMENT_FAILED') toast.error('The payment didn’t go through. You can try again.');
        else if (b.status !== 'AWAITING_PAYMENT') toast.success('Payment received. The AI is building your shop.');
      })
      .catch((e) => toast.error(getApiError(e, 'Could not confirm the payment yet. Refresh in a moment.')))
      .finally(() => {
        qc.invalidateQueries({ queryKey: ['shop-builder'] });
        router.replace('/dashboard/shop-builder');
      });
  }, [returnRef, qc, router]);

  if (access && !isOwner) {
    return <Notice title="Only the business owner can order a shop build" text="Ask the owner to set it up. You can still edit the store from Storefront." />;
  }
  if (isLoading || !data) return <Skeleton className="h-96 rounded-2xl" />;
  if (!data.available) return <Notice title="The AI shop builder isn’t switched on yet" text="It will appear here as soon as it is available." />;

  const current = data.current;
  const busy = current && (current.status === 'PAID' || current.status === 'BUILDING');

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-16">
      <header className="space-y-1">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          <Sparkles className="h-3.5 w-3.5" /> Build with AI
        </p>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Let AI build your shop</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Tell us what you sell and send your price list. The AI adds your products and designs your store in the template you choose.
          Nothing goes live until you’ve checked it, changed anything you like, and pressed Publish.
        </p>
      </header>

      {busy && current ? (
        <Building build={current} />
      ) : current?.status === 'READY' ? (
        <Review build={current} />
      ) : current?.status === 'FAILED' ? (
        <Failed build={current} />
      ) : (
        <>
          {current?.status === 'PUBLISHED' && (
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <Check className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                Your AI-built shop is live. You can keep editing it from <Link className="font-semibold underline" href="/dashboard/storefront">Storefront</Link> and{' '}
                <Link className="font-semibold underline" href="/dashboard/products">Products</Link>, or order another build below.
              </p>
            </div>
          )}
          {(current?.status === 'AWAITING_PAYMENT' || current?.status === 'PAYMENT_FAILED') && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Your last order wasn’t paid, so nothing was built. Fill in the brief and pay to start.</p>
          )}
          <BriefForm overview={data} />
        </>
      )}
    </div>
  );
}

function Notice({ title, text }: { title: string; text: string }) {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border bg-card p-8 text-center">
      <Sparkles className="mx-auto h-8 w-8 text-primary" />
      <h1 className="mt-3 text-lg font-semibold">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

// ─── The brief ────────────────────────────────────────────────────────────────

function BriefForm({ overview }: { overview: ShopBuilderOverview }) {
  const { business } = useMyBusiness();
  const [tier, setTier] = useState<ShopBuildTier>('STARTER');
  const [colour, setColour] = useState<string>(business?.themeColor ?? DEFAULT_PRIMARY);
  const [templateId, setTemplateId] = useState<string>('grove');
  const [about, setAbout] = useState('');
  const [priceList, setPriceList] = useState('');
  const [menuPhotos, setMenuPhotos] = useState<string[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [links, setLinks] = useState('');
  const [hours, setHours] = useState('');
  const [delivery, setDelivery] = useState('');
  const [notes, setNotes] = useState('');
  const [uploading, setUploading] = useState(0);

  const offer = overview.tiers.find((t) => t.tier === tier) ?? overview.tiers[0];
  const template = TEMPLATES.find((t) => t.id === templateId) ?? TEMPLATES[0];
  const built = useMemo(() => TEMPLATES.map((t) => ({ t, design: t.build(colour) })), [colour]);

  const problem =
    about.trim().length < 10
      ? about.trim()
        ? 'Tell us a bit more about what you sell (a sentence or two).'
        : 'Tell us a little about what you sell (step 3).'
      : !priceList.trim() && menuPhotos.length === 0
        ? 'Add your price list in step 3: type it in or upload a photo of it.'
        : uploading > 0
          ? 'Wait for your photos to finish uploading.'
          : null;

  const pay = useMutation({
    mutationFn: () =>
      shopBuilderApi.start({ tier, templateId: template.id, baseDesign: template.build(colour), about, priceList, menuPhotos, photos, links, hours, delivery, notes }),
    onSuccess: ({ url }) => window.location.assign(url),
    onError: (e) => toast.error(getApiError(e, 'Could not start the payment.')),
  });

  return (
    <div className="space-y-6">
      <Section step={1} title="Choose a package">
        <div className="grid gap-3 sm:grid-cols-2">
          {overview.tiers.map((t) => (
            <button
              key={t.tier}
              type="button"
              onClick={() => setTier(t.tier)}
              aria-pressed={tier === t.tier}
              className={cn(
                'rounded-xl border bg-card p-4 text-left outline-none transition-[border-color,box-shadow] focus-visible:ring-3 focus-visible:ring-ring/50',
                tier === t.tier ? 'border-primary ring-1 ring-primary' : 'hover:border-foreground/30',
              )}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold">{t.name}</span>
                <span className="text-lg font-bold tabular-nums">{naira(t.price)}</span>
              </div>
              <ul className="mt-2 space-y-1">
                {t.includes.map((i) => (
                  <li key={i} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> {i}
                  </li>
                ))}
              </ul>
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">One-off payment. Once it’s built, you can change anything yourself (words, colours, photos, products and prices) for free, before or after you publish. If the build stops part-way, you can retry at no extra cost.</p>
      </Section>

      <Section step={2} title="Pick your look" hint="Your colour and template. You can change both later.">
        <div className="flex flex-wrap items-center gap-2">
          <input type="color" aria-label="Brand colour" value={colour} onChange={(e) => setColour(e.target.value.toLowerCase())} className="h-9 w-11 cursor-pointer rounded-lg border bg-transparent p-0.5" />
          {SWATCHES.map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={`Use ${hex}`}
              aria-pressed={colour === hex}
              onClick={() => setColour(hex)}
              className={cn('h-7 w-7 rounded-full border-2', colour === hex ? 'scale-110 border-foreground' : 'border-white shadow-sm')}
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {built.map(({ t, design }) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTemplateId(t.id)}
              aria-pressed={templateId === t.id}
              className={cn(
                'rounded-xl border bg-card p-2 text-left outline-none transition-[border-color,box-shadow] focus-visible:ring-3 focus-visible:ring-ring/50',
                templateId === t.id ? 'border-primary ring-1 ring-primary' : 'hover:border-foreground/30',
              )}
            >
              <DesignThumbnail design={design} />
              <p className="mt-1.5 flex items-center gap-1 text-sm font-semibold">
                {t.name} {templateId === t.id && <Check className="h-3.5 w-3.5 text-primary" />}
              </p>
              <p className="text-[11px] leading-snug text-muted-foreground">{t.bestFor}</p>
            </button>
          ))}
        </div>
      </Section>

      <Section step={3} title="Tell us about your business">
        <Field label="What do you sell, and who for?" hint="A few sentences in your own words. The AI writes your store in this voice.">
          <Textarea rows={4} maxLength={2000} value={about} onChange={(e) => setAbout(e.target.value)} placeholder="Healthy drinks and food in Lekki: tigernut, sugar-free zobo, fresh juices, parfaits and wraps. We also do hampers and event catering." />
        </Field>
        <Field label="Your price list" hint={`Type it (one item per line, with its price), or upload photos of your menu below. Up to ${offer.maxProducts} products with ${offer.name}.`}>
          <Textarea rows={6} maxLength={8000} value={priceList} onChange={(e) => setPriceList(e.target.value)} placeholder={'Plain tigernut drink - 3000 per bottle\nSugar-free zobo - 2500 per bottle\nChicken wrap combo - 13500'} className="font-mono text-sm" />
        </Field>
        <PhotoGrid label="Photos of your menu or price list (optional)" max={5} value={menuPhotos} onChange={setMenuPhotos} onBusy={(d) => setUploading((n) => n + d)} />
      </Section>

      <Section step={4} title="Your photos" hint="Product photos, your shop, your best pictures. The AI matches them to products and uses the best ones on your store.">
        <PhotoGrid label="Up to 20 photos" max={20} value={photos} onChange={setPhotos} onBusy={(d) => setUploading((n) => n + d)} numbered />
      </Section>

      <Section step={5} title="A few details (optional)">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Instagram, TikTok or website">
            <Input maxLength={500} value={links} onChange={(e) => setLinks(e.target.value)} placeholder="https://instagram.com/yourshop" />
          </Field>
          <Field label="Opening hours">
            <Input maxLength={400} value={hours} onChange={(e) => setHours(e.target.value)} placeholder="Mon–Sat 8am–7pm" />
          </Field>
        </div>
        <Field label="Delivery, pickup and where you are">
          <Textarea rows={2} maxLength={1000} value={delivery} onChange={(e) => setDelivery(e.target.value)} placeholder="Pickup from our store in Lekki Phase 1. Same-day delivery across Lagos for orders before 2pm." />
        </Field>
        <Field
          label="Tell the AI how you want your website (optional)"
          hint="The look, what to show first, what to say about you. Anything you'd tell a designer."
        >
          <Textarea
            rows={4}
            maxLength={2000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={'Clean and minimal, lots of white space. Put our hampers first and use photo 3 at the top.\nMention we\'re NAFDAC approved and take custom orders for birthdays and office events.'}
          />
        </Field>
      </Section>

      <div className="sticky bottom-3 z-10 flex flex-col gap-2 rounded-2xl border bg-card/95 p-4 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm">
          <p className="font-semibold">
            {offer.name} · {template.name} template · {naira(offer.price)}
          </p>
          {/* Why the button is greyed out, where they'll see it: the one thing left to fill in. */}
          <p role={problem ? 'alert' : undefined} className={cn('text-xs', problem ? 'font-medium text-amber-700 dark:text-amber-300' : 'text-muted-foreground')}>
            {problem ?? 'You’ll pay on Paystack, then the AI starts building straight away. You can edit everything yourself afterwards.'}
          </p>
        </div>
        <Button size="lg" disabled={!!problem || pay.isPending} onClick={() => pay.mutate()} className="gap-2">
          {pay.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
          Pay {naira(offer.price)} and build my shop
        </Button>
      </div>
    </div>
  );
}

function Section({ step, title, hint, children }: { step: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{step}</span>
        <div>
          <h2 className="font-semibold">{title}</h2>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Several photos at once: pick or drop files, they upload and show as numbered thumbnails. */
function PhotoGrid({ label, max, value, onChange, onBusy, numbered }: { label: string; max: number; value: string[]; onChange: (v: string[]) => void; onBusy: (delta: number) => void; numbered?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef(value);
  latest.current = value;
  const [pending, setPending] = useState(0);

  const add = async (files: FileList | null) => {
    if (!files) return;
    const room = max - latest.current.length;
    const picked = Array.from(files).filter((f) => /^image\/(png|jpe?g|gif|webp)$/.test(f.type)).slice(0, Math.max(0, room));
    if (picked.length < files.length) toast.message(`Only photos (PNG, JPG, GIF, WebP), up to ${max}.`);
    for (const file of picked) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} is over 5 MB.`);
        continue;
      }
      setPending((n) => n + 1);
      onBusy(1);
      try {
        const url = await uploadsApi.uploadFile(file);
        onChange([...latest.current, url]);
      } catch (e) {
        toast.error(getApiError(e, `Could not upload ${file.name}.`));
      } finally {
        setPending((n) => n - 1);
        onBusy(-1);
      }
    }
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div
        className="grid grid-cols-3 gap-2 sm:grid-cols-6"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          add(e.dataTransfer.files);
        }}
      >
        {value.map((url, i) => (
          <div key={url} className="group relative aspect-square overflow-hidden rounded-lg border bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="h-full w-full object-cover" />
            {numbered && <span className="absolute left-1 top-1 rounded bg-black/70 px-1.5 text-[11px] font-semibold text-white">{i + 1}</span>}
            <button
              type="button"
              aria-label={`Remove photo ${i + 1}`}
              onClick={() => onChange(value.filter((u) => u !== url))}
              className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white opacity-90 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {Array.from({ length: pending }).map((_, i) => (
          <div key={`p${i}`} className="flex aspect-square items-center justify-center rounded-lg border bg-muted">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ))}
        {value.length + pending < max && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-xs text-muted-foreground hover:border-foreground/40 hover:text-foreground"
          >
            <ImagePlus className="h-5 w-5" />
            Add
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/gif,image/webp" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
      <p className="text-xs text-muted-foreground">{value.length}/{max} · Drop photos here or tap Add. Up to 5 MB each.</p>
    </div>
  );
}

// ─── Building ─────────────────────────────────────────────────────────────────

const STEPS = ['Reading your brief', 'Adding your products', 'Designing your store', 'Ready to review'];

function Building({ build }: { build: ShopBuild }) {
  const p = (build.progress ?? '').toLowerCase();
  const step = p.includes('design') ? 2 : p.includes('product') || p.includes('added') ? 1 : 0;
  const revising = build.revisionsUsed > 0 && !!build.builtAt;
  return (
    <section className="rounded-2xl border bg-card p-6 sm:p-8" aria-live="polite">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Loader2 className="h-5 w-5 animate-spin" />
        </span>
        <div>
          <h2 className="text-lg font-semibold">{revising ? 'Making your changes…' : 'Building your shop…'}</h2>
          <p className="text-sm text-muted-foreground">{build.progress ?? 'Starting'}. This usually takes a few minutes; you can leave this page and come back.</p>
        </div>
      </div>
      {!revising && (
        <ol className="mt-6 grid gap-2 sm:grid-cols-4">
          {STEPS.map((s, i) => (
            <li
              key={s}
              className={cn('rounded-xl border p-3 text-sm', i < step ? 'border-primary/30 bg-primary/5' : i === step ? 'border-primary ring-1 ring-primary' : 'text-muted-foreground')}
            >
              <span className="flex items-center gap-1.5 font-medium">
                {i < step ? <Check className="h-4 w-4 text-primary" /> : i === step ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : <span className="h-4 w-4" />}
                {s}
              </span>
            </li>
          ))}
        </ol>
      )}
      {build.productCount > 0 && <p className="mt-4 text-sm">{build.productCount} product{build.productCount === 1 ? '' : 's'} added so far.</p>}
    </section>
  );
}

function Failed({ build }: { build: ShopBuild }) {
  const qc = useQueryClient();
  const retry = useMutation({
    mutationFn: () => shopBuilderApi.retry(build.uuid),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shop-builder'] }),
    onError: (e) => toast.error(getApiError(e, 'Could not restart the build.')),
  });
  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
      <h2 className="text-lg font-semibold">The build stopped part-way</h2>
      <p className="mt-1 text-sm">
        {build.productCount > 0 ? `It added ${build.productCount} products before stopping. ` : ''}Try again and it carries on from where it stopped. There’s no extra charge.
      </p>
      <Button className="mt-4 gap-2" onClick={() => retry.mutate()} disabled={retry.isPending}>
        {retry.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Try again
      </Button>
    </section>
  );
}

// ─── Review and publish ───────────────────────────────────────────────────────

function Review({ build }: { build: ShopBuild }) {
  const qc = useQueryClient();
  const { business } = useMyBusiness();
  const [request, setRequest] = useState('');
  const [confirm, setConfirm] = useState(false);
  const left = build.revisionsAllowed - build.revisionsUsed;

  const preview = useMutation({
    mutationFn: storefrontDesignApi.createPreviewLink,
    onSuccess: (state) => {
      if (business && state.previewToken) window.open(`${storefrontUrl(business.slug)}?preview=${encodeURIComponent(state.previewToken)}`, '_blank', 'noopener');
    },
    onError: (e) => toast.error(getApiError(e, 'Could not open the preview.')),
  });
  const revise = useMutation({
    mutationFn: () => shopBuilderApi.revise(build.uuid, request.trim()),
    onSuccess: () => {
      setRequest('');
      qc.invalidateQueries({ queryKey: ['shop-builder'] });
    },
    onError: (e) => toast.error(getApiError(e, 'Could not send your request.')),
  });
  const publish = useMutation({
    mutationFn: () => shopBuilderApi.publish(build.uuid),
    onSuccess: () => {
      setConfirm(false);
      toast.success('Your shop is live!');
      qc.invalidateQueries({ queryKey: ['shop-builder'] });
      qc.invalidateQueries({ queryKey: ['storefront-design'] });
    },
    onError: (e) => toast.error(getApiError(e, 'Could not publish.')),
  });

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border bg-card p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <Check className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-semibold">Your shop is ready to review</h2>
            <p className="text-sm text-muted-foreground">
              {build.productCount} product{build.productCount === 1 ? '' : 's'} added, hidden until you publish. Shoppers still see your current store.
            </p>
          </div>
        </div>
        {build.summary && <p className="mt-5 whitespace-pre-line rounded-xl bg-muted/60 p-4 text-sm leading-relaxed">{build.summary}</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          <Button variant="outline" className="gap-2" onClick={() => preview.mutate()} disabled={preview.isPending}>
            {preview.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ExternalLink className="h-4 w-4" />} Preview my shop
          </Button>
          <Link href="/dashboard/storefront" className={buttonVariants({ variant: 'outline', className: 'gap-2' })}>
            <Paintbrush className="h-4 w-4" /> Edit the design
          </Link>
          <Link href="/dashboard/products" className={buttonVariants({ variant: 'outline', className: 'gap-2' })}>
            <Package className="h-4 w-4" /> Check products and prices
          </Link>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Change anything yourself before publishing: your edits are kept. In the editor, save your changes but don’t press its Publish; use Publish here so your products go live with the design.
        </p>
      </section>

      <section className="rounded-2xl border bg-card p-6">
        <h3 className="font-semibold">Ask the AI for changes</h3>
        <p className="text-sm text-muted-foreground">
          {left > 0 ? `${left} round${left === 1 ? '' : 's'} left. Describe everything you want changed in one message.` : 'You’ve used your AI changes. You can still edit everything yourself.'}
        </p>
        {build.revisions.length > 0 && (
          <ul className="mt-3 space-y-1">
            {build.revisions.map((r, i) => (
              <li key={i} className="text-xs text-muted-foreground">
                Asked: “{r}”
              </li>
            ))}
          </ul>
        )}
        {left > 0 && (
          <div className="mt-3 space-y-2">
            <Textarea rows={3} maxLength={1000} value={request} onChange={(e) => setRequest(e.target.value)} placeholder="Make the heading warmer, use photo 4 in the hero, and add our Saturday hours." />
            <Button onClick={() => revise.mutate()} disabled={request.trim().length < 3 || revise.isPending} className="gap-2">
              {revise.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />} Make these changes
            </Button>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-semibold">Happy with it?</h3>
          <p className="text-sm text-muted-foreground">Publishing shows your new design and all {build.productCount} products to shoppers.</p>
        </div>
        <Button size="lg" onClick={() => setConfirm(true)} className="gap-2">
          <Sparkles className="h-4 w-4" /> Publish my shop
        </Button>
      </section>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Publish your shop?</DialogTitle>
            <DialogDescription>Shoppers will see the new design and the {build.productCount} products straight away. You can keep editing afterwards.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>
              Not yet
            </Button>
            <Button onClick={() => publish.mutate()} disabled={publish.isPending} className="gap-2">
              {publish.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Publish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
