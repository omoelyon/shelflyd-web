'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Sparkles } from 'lucide-react';
import { useStorefront } from '../storefront-context';

// The chat (its message list, product and checkout cards, streaming) is a separate download, fetched when the shopper
// first points at or opens the launcher, so it isn't part of every store page's first load.
const loadPanel = () => import('./assistant-panel');
const AssistantPanel = dynamic(loadPanel, { ssr: false });

/**
 * The store's AI shopping assistant: a launcher in the corner that opens a chat (full screen on a phone, a panel on
 * larger screens). Shoppers describe what they want; the assistant shows products, puts a cart together and shows a
 * checkout card with the real total and a Pay button. Hidden in the editor preview and when the store has it off.
 */
export default function StoreAssistant() {
  const { info, slug, preview } = useStorefront();
  const [open, setOpen] = useState(false);
  if (preview || !info?.assistant) return null;
  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          onPointerEnter={() => void loadPanel()}
          onFocus={() => void loadPanel()}
          className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-[60] flex h-12 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-sm font-semibold text-primary-foreground shadow-[0_10px_30px_-8px_rgba(9,20,38,0.45)] transition-transform duration-200 hover:scale-[1.03] active:scale-95 sf-pop"
          aria-label={`Ask ${info.name}`}
        >
          <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
          <span className="max-w-[9rem] truncate">Ask {info.name}</span>
        </button>
      )}
      {open && <AssistantPanel slug={slug} businessId={info.id} onClose={() => setOpen(false)} />}
    </>
  );
}
