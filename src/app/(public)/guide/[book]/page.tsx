import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PUBLIC_GUIDES, publicGuide } from '@/lib/guide';
import { GuideContents } from '@/components/features/guide/guide-article';

export function generateStaticParams() {
  return PUBLIC_GUIDES.map((b) => ({ book: b.key }));
}

export async function generateMetadata({ params }: { params: Promise<{ book: string }> }): Promise<Metadata> {
  const book = publicGuide((await params).book);
  return book ? { title: `${book.title} · Shelflyd`, description: book.summary } : {};
}

export default async function GuideBookPage({ params }: { params: Promise<{ book: string }> }) {
  const book = publicGuide((await params).book);
  if (!book) notFound();
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <Link href="/guide" className="text-xs font-medium text-[#0058be] hover:underline">← Shelflyd guide</Link>
      <h1 className="mt-3 text-3xl font-bold text-[#091426]" style={{ textWrap: 'balance', fontFamily: 'var(--font-manrope)' }}>{book.title}</h1>
      <p className="mt-2 max-w-[60ch] text-muted-foreground">{book.summary}</p>
      <div className="mt-8">
        <GuideContents book={book} basePath={`/guide/${book.key}`} tone="public" />
      </div>
    </div>
  );
}
