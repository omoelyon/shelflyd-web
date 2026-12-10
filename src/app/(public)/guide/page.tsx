import type { Metadata } from 'next';
import Link from 'next/link';
import { Store, CalendarDays, ArrowRight } from 'lucide-react';
import { PUBLIC_GUIDES } from '@/lib/guide';
import { inReadingOrder } from '@/lib/guide/types';

export const metadata: Metadata = {
  title: 'Guide · Shelflyd',
  description: 'How to sell on Shelflyd and run an event market: set up your store, get paid, handle orders and more.',
};

const ICONS: Record<string, typeof Store> = { sellers: Store, organisers: CalendarDays };

export default function GuideHome() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-3xl font-bold text-[#091426]" style={{ textWrap: 'balance', fontFamily: 'var(--font-manrope)' }}>
        Shelflyd guide
      </h1>
      <p className="mt-2 max-w-[60ch] text-muted-foreground">
        Step-by-step help for running a store or an event market on Shelflyd. Pick the guide that fits you.
      </p>

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {PUBLIC_GUIDES.map((book) => {
          const Icon = ICONS[book.key] ?? Store;
          const first = inReadingOrder(book)[0];
          return (
            <section key={book.key} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eff4ff] text-[#0058be]">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-xl font-semibold text-[#091426]" style={{ fontFamily: 'var(--font-manrope)' }}>{book.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{book.summary}</p>
              <ul className="mt-4 flex flex-col gap-1.5 text-sm">
                {inReadingOrder(book).slice(0, 6).map((a) => (
                  <li key={a.slug}>
                    <Link href={`/guide/${book.key}/${a.slug}`} className="text-[#0058be] hover:underline">{a.title}</Link>
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex flex-wrap gap-3 pt-6">
                {first && (
                  <Link href={`/guide/${book.key}/${first.slug}`} className="inline-flex items-center gap-1.5 rounded-lg bg-[#0058be] px-4 py-2 text-sm font-semibold text-white hover:bg-[#004a9f]">
                    Start reading <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}
                <Link href={`/guide/${book.key}`} className="inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium text-[#0058be] hover:bg-[#eff4ff]">
                  All {book.articles.length} topics
                </Link>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
