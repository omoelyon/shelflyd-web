'use client';

import { useSyncExternalStore } from 'react';
import { Info, AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { usePlatformFeatures } from '@/lib/features';
import { cn } from '@/lib/utils';

const TONES = {
  info: { box: 'bg-(--d-accent-soft) text-[#0b2a5b]', Icon: Info },
  warning: { box: 'bg-amber-50 text-amber-950', Icon: AlertTriangle },
  success: { box: 'bg-emerald-50 text-emerald-950', Icon: CheckCircle2 },
} as const;

const CHANGED = 'site-notice-change';

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}

function isDismissed(key: string): boolean {
  try {
    return !!key && localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

/** Shelflyd's site-wide notice (maintenance, announcements), set from admin. Each message can be dismissed once. */
export default function SiteNotice() {
  const { data } = usePlatformFeatures();
  const notice = data?.notice;
  const key = notice ? `site-notice:${notice.message}` : '';
  // Dismissals live in this browser; hidden while rendering on the server so it never flashes.
  const dismissed = useSyncExternalStore(subscribe, () => isDismissed(key), () => true);
  if (!notice?.enabled || !notice.message || dismissed) return null;
  const tone = TONES[notice.tone] ?? TONES.info;
  return (
    <div role="status" className={cn('flex items-start gap-2 px-4 py-2.5 text-sm', tone.box)}>
      <tone.Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1">{notice.message}</p>
      <button
        type="button"
        aria-label="Dismiss notice"
        onClick={() => {
          try {
            localStorage.setItem(key, '1');
          } catch {
            // storage blocked: it just comes back next visit
          }
          window.dispatchEvent(new Event(CHANGED));
        }}
        className="shrink-0 rounded p-0.5 opacity-60 hover:opacity-100"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
