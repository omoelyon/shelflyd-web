'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Link2, Share2 } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * "Share" for a product: the phone's own share sheet where there is one (WhatsApp, Instagram, SMS… whatever is
 * installed), otherwise a small menu with WhatsApp and Copy link. The link shows a preview card (photo, name, price)
 * wherever it's pasted. Styled with currentColor so it fits any store design.
 */
export default function ShareButton({ title, text, className }: {
  title: string;
  /** The message that goes with the link, e.g. "Chocolate cake, ₦15,000 at Kemi Bakes". */
  text: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // The page's own address without tracking bits: the clean link is the one with the preview.
  const link = () => `${window.location.origin}${window.location.pathname}`;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const share = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text, url: link() });
        return;
      } catch (e) {
        // Closing the share sheet isn't an error; anything else falls through to the menu.
        if ((e as Error)?.name === 'AbortError') return;
      }
    }
    setOpen((o) => !o);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link());
      setCopied(true);
      setTimeout(() => { setCopied(false); setOpen(false); }, 1500);
    } catch {
      setOpen(false);
    }
  };

  return (
    <div ref={box} className={cn('relative shrink-0', className)}>
      <button type="button" onClick={share} aria-haspopup="menu" aria-expanded={open}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-current/20 px-3.5 text-sm font-medium opacity-90 transition hover:opacity-100 hover:bg-current/5">
        <Share2 className="h-4 w-4" aria-hidden="true" /> Share
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-2 w-48 overflow-hidden rounded-xl border border-black/10 bg-white py-1 text-sm text-slate-900 shadow-lg">
          <a role="menuitem" href={`https://wa.me/?text=${encodeURIComponent(`${text} ${link()}`)}`} target="_blank" rel="noopener noreferrer"
            onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2 hover:bg-slate-50">
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-[#25d366]" aria-hidden="true">
              <path d="M12 2a10 10 0 0 0-8.66 15l-1.3 4.76 4.88-1.28A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-2.9.76.78-2.83-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.22-.08-.39-.12-.55.12-.16.25-.63.8-.78.97-.14.16-.29.18-.53.06a6.7 6.7 0 0 1-1.97-1.22 7.4 7.4 0 0 1-1.37-1.7c-.14-.25 0-.38.11-.5l.37-.43c.12-.14.16-.25.25-.41.08-.16.04-.31-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47a.9.9 0 0 0-.65.31 2.75 2.75 0 0 0-.86 2.04 4.77 4.77 0 0 0 1 2.53 10.9 10.9 0 0 0 4.18 3.69c.58.25 1.04.4 1.4.52.58.19 1.12.16 1.54.1.47-.07 1.46-.6 1.66-1.17.2-.58.2-1.07.15-1.17-.06-.1-.22-.16-.47-.29Z" />
            </svg>
            WhatsApp
          </a>
          <button role="menuitem" type="button" onClick={copy} className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-slate-50">
            {copied ? <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" /> : <Link2 className="h-4 w-4 text-slate-500" aria-hidden="true" />}
            {copied ? 'Link copied' : 'Copy link'}
          </button>
        </div>
      )}
    </div>
  );
}
