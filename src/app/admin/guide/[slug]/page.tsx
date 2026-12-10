import { notFound } from 'next/navigation';
import { ADMIN_GUIDE } from '@/lib/guide/admin';
import { guideArticle } from '@/lib/guide/types';
import { GuideArticleView } from '@/components/features/guide/guide-article';

export function generateStaticParams() {
  return ADMIN_GUIDE.articles.map((a) => ({ slug: a.slug }));
}

export default async function AdminGuideArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const article = guideArticle(ADMIN_GUIDE, (await params).slug);
  if (!article) notFound();
  return (
    <div className="mx-auto max-w-5xl">
      <GuideArticleView book={ADMIN_GUIDE} article={article} basePath="/admin/guide" tone="admin"
        home={{ label: 'Team guide', href: '/admin/guide' }} />
    </div>
  );
}
