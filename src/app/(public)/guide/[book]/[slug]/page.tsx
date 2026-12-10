import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PUBLIC_GUIDES, publicGuide } from '@/lib/guide';
import { guideArticle } from '@/lib/guide/types';
import { GuideArticleView } from '@/components/features/guide/guide-article';

export function generateStaticParams() {
  return PUBLIC_GUIDES.flatMap((b) => b.articles.map((a) => ({ book: b.key, slug: a.slug })));
}

async function find(params: Promise<{ book: string; slug: string }>) {
  const { book: key, slug } = await params;
  const book = publicGuide(key);
  const article = book && guideArticle(book, slug);
  return book && article ? { book, article } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ book: string; slug: string }> }): Promise<Metadata> {
  const found = await find(params);
  return found ? { title: `${found.article.title} · ${found.book.title} · Shelflyd`, description: found.article.summary } : {};
}

export default async function GuideArticlePage({ params }: { params: Promise<{ book: string; slug: string }> }) {
  const found = await find(params);
  if (!found) notFound();
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <GuideArticleView book={found.book} article={found.article} basePath={`/guide/${found.book.key}`} tone="public"
        home={{ label: 'Shelflyd guide', href: '/guide' }} />
    </div>
  );
}
