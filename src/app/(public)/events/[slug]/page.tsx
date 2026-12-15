import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { HydrationBoundary } from '@tanstack/react-query';
import { dehydrated, eventInfo, prefetchEvent, serverQueryClient } from '@/lib/server-queries';
import { MARKETPLACE_URL } from '@/lib/seo';
import { daysSummary } from '@/lib/events';
import EventMarket from './client';

interface Props {
  params: Promise<{ slug: string }>;
}

/** Built on its first visit, then cached and refreshed in the background (see lib/server-queries). */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const canonical = `${MARKETPLACE_URL}/events/${slug}`;
  try {
    const event = await eventInfo(slug);
    if (!event) return { title: 'Event not found · Shelflyd', robots: { index: false } };
    const when = daysSummary(event.days);
    const description = [`Shop ${event.stores.length || 'the'} businesses selling at ${event.name}`, when, event.venue].filter(Boolean).join(' · ');
    return {
      title: `${event.name} market · Shelflyd`,
      description,
      alternates: { canonical },
      openGraph: { title: event.name, description, url: canonical, images: event.bannerUrl ? [event.bannerUrl] : undefined },
    };
  } catch {
    return { title: 'Event · Shelflyd', alternates: { canonical } };
  }
}

/** An event's market: the businesses taking part and their products, sent with the first page already in it. */
export default async function Page({ params }: Props) {
  const { slug } = await params;
  const qc = serverQueryClient();
  const event = await prefetchEvent(qc, slug);
  if (event === null) notFound();
  return (
    <HydrationBoundary state={dehydrated(qc)}>
      <EventMarket slug={slug} />
    </HydrationBoundary>
  );
}
