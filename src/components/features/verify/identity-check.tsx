'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Camera, Check, Clock, Fingerprint, RotateCcw, ShieldAlert, Upload } from 'lucide-react';
import { identityApi, type IdType, type IdentityStatus } from '@/lib/api/verification';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn, getApiError } from '@/lib/utils';

/** Longest side of the selfie we send: plenty for a face match, small enough to upload on a slow network. */
const MAX_SIDE = 720;

/**
 * Seller verification, step two: BVN or NIN with a selfie, checked by Dojah. Shown once ID checks are switched on.
 * The selfie goes straight to the check and isn't saved anywhere.
 */
export default function IdentityCheck() {
  const { data } = useQuery({ queryKey: ['identity'], queryFn: identityApi.status });
  if (!data?.available) return null;

  return (
    <section id="identity" aria-labelledby="identity-title" className="scroll-mt-20 space-y-3">
      <div>
        <h2 id="identity-title" className="text-base font-semibold text-(--d-ink)">Confirm your identity</h2>
        <p className="mt-0.5 text-sm text-(--d-muted)">Your BVN or NIN and a selfie. It takes about a minute.</p>
      </div>
      <div className="overflow-hidden rounded-2xl border border-(--d-line) bg-(--d-surface)">
        {data.state === 'VERIFIED' ? (
          <Row tone="good" icon={Check} title="Identity confirmed" text={data.idType && data.last4 ? `${data.idType} ending ${data.last4}` : 'Checked'} />
        ) : data.state === 'REVIEW' ? (
          <Row tone="wait" icon={Clock} title="With the Shelflyd team" text={data.reason ?? 'We’re reviewing your check and will let you know.'} />
        ) : (
          <CheckForm status={data} />
        )}
      </div>
    </section>
  );
}

function Row({ tone, icon: Icon, title, text }: { tone: 'good' | 'wait'; icon: typeof Check; title: string; text: string }) {
  return (
    <div className="flex items-center gap-4 px-5 py-4">
      <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
        tone === 'good' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600')}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 text-sm">
        <p className="font-medium text-(--d-ink)">{title}</p>
        <p className="text-(--d-muted)">{text}</p>
      </div>
    </div>
  );
}

function CheckForm({ status }: { status: IdentityStatus }) {
  const qc = useQueryClient();
  const [idType, setIdType] = useState<IdType>('BVN');
  const [number, setNumber] = useState('');
  const [selfie, setSelfie] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const outOfTries = status.triesLeft <= 0;

  const check = useMutation({
    mutationFn: () => identityApi.check({ idType, number, selfie: selfie!, consent }),
    onSuccess: (s) => {
      qc.setQueryData(['identity'], s);
      qc.invalidateQueries({ queryKey: ['setup-status'] });
      if (s.state === 'VERIFIED') toast.success('Identity confirmed');
      else if (s.state === 'REVIEW') toast.message('Sent to the Shelflyd team for review');
      else {
        toast.error(s.reason ?? 'That check didn’t pass.');
        setSelfie(null);
      }
    },
    onError: (e) => toast.error(getApiError(e, 'The check didn’t go through. Try again.')),
  });

  const ready = number.length === 11 && !!selfie && consent && !outOfTries;

  return (
    <form
      className="space-y-5 px-5 py-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) check.mutate();
      }}
    >
      {(status.state === 'FAILED' || status.state === 'REJECTED') && status.reason && (
        <p className="flex gap-2 rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-700">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{status.reason}</span>
        </p>
      )}

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-(--d-ink)">Which ID?</legend>
        <div className="inline-flex rounded-xl bg-(--d-muted-bg) p-1" role="radiogroup">
          {(['BVN', 'NIN'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={idType === t}
              onClick={() => setIdType(t)}
              className={cn('rounded-lg px-4 py-1.5 text-sm font-medium transition-colors',
                idType === t ? 'bg-(--d-surface) text-(--d-ink) shadow-sm' : 'text-(--d-muted) hover:text-(--d-ink)')}
            >
              {t}
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="id-number" className="mb-2 block text-sm font-medium text-(--d-ink)">Your {idType}</label>
        <Input
          id="id-number"
          inputMode="numeric"
          autoComplete="off"
          maxLength={11}
          placeholder="11 digits"
          value={number}
          onChange={(e) => setNumber(e.target.value.replace(/\D/g, '').slice(0, 11))}
          className="max-w-xs font-mono tracking-wider"
        />
        <p className="mt-1.5 text-xs text-(--d-faint)">
          {idType === 'BVN'
            ? 'Don’t know it? Dial *565*0# from the phone number your bank has.'
            : 'Don’t know it? Dial *346# from the phone number linked to your NIN.'}
        </p>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-(--d-ink)">A selfie</p>
        <SelfieCapture value={selfie} onChange={setSelfie} />
      </div>

      <label className="flex gap-3 text-sm text-(--d-muted)">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-(--d-accent)" />
        <span>
          I allow Shelflyd to check my {idType} and selfie with Dojah, a licensed identity provider. Shelflyd keeps only the result,
          never the number or the photos. <Link href="/legal/privacy" target="_blank" className="underline">Privacy policy</Link>
        </span>
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={!ready || check.isPending}>
          <Fingerprint className="mr-1.5 h-4 w-4" aria-hidden="true" />
          {check.isPending ? 'Checking… this takes a few seconds' : 'Check my identity'}
        </Button>
        <span className="text-xs text-(--d-faint)">
          {outOfTries ? 'You’ve used today’s tries. Try again tomorrow.' : `${status.triesLeft} ${status.triesLeft === 1 ? 'try' : 'tries'} left today`}
        </span>
      </div>
    </form>
  );
}

/**
 * The front camera in the page, with a button to take the photo. Where the camera can't open (no permission, an
 * old browser), the phone's own camera or a photo file instead. Either way the photo is shrunk to a JPEG here.
 */
function SelfieCapture({ value, onChange }: { value: string | null; onChange: (dataUrl: string | null) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [live, setLive] = useState(false);
  const [cameraFailed, setCameraFailed] = useState(false);

  const stop = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setLive(false);
  };
  useEffect(() => stop, []);

  const open = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraFailed(true);
      fileRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false });
      streamRef.current = stream;
      setLive(true);
      // The video element renders once `live` is set; attach on the next frame.
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setCameraFailed(true);
      toast.error('We couldn’t open your camera. Allow camera access, or use your phone’s camera below.');
    }
  };

  const snap = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    onChange(toJpeg(v, v.videoWidth, v.videoHeight));
    stop();
  };

  const fromFile = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      onChange(toJpeg(img, img.naturalWidth, img.naturalHeight));
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      toast.error('That photo couldn’t be read. Try another.');
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/3] w-full max-w-xs overflow-hidden rounded-2xl bg-(--d-muted-bg)">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element -- a local data: URL, not something to optimise
          <img src={value} alt="Your selfie" className="h-full w-full object-cover" />
        ) : live ? (
          <video ref={videoRef} playsInline muted className="h-full w-full -scale-x-100 object-cover" aria-label="Camera preview" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-xs text-(--d-faint)">
            <Camera className="h-6 w-6" aria-hidden="true" />
            Face the camera in good light, on your own, without glasses or a cap.
          </div>
        )}
        {live && !value && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-[14%] rounded-[50%] border-2 border-white/70" />
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {value ? (
          <Button type="button" variant="outline" size="sm" onClick={() => { onChange(null); void open(); }}>
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Retake
          </Button>
        ) : live ? (
          <>
            <Button type="button" size="sm" onClick={snap}><Camera className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Take photo</Button>
            <Button type="button" variant="ghost" size="sm" onClick={stop}>Cancel</Button>
          </>
        ) : (
          <Button type="button" variant="outline" size="sm" onClick={open}>
            <Camera className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Open camera
          </Button>
        )}
        {cameraFailed && !value && !live && (
          <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
            <Upload className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Use phone camera
          </Button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png"
          capture="user"
          className="hidden"
          onChange={(e) => {
            fromFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );
}

/** Draws the picture onto a canvas no larger than MAX_SIDE and returns it as a JPEG data: URL. */
function toJpeg(source: CanvasImageSource, width: number, height: number): string {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.88);
}
