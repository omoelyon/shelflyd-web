import type { Metadata } from 'next';
import { eventInfo } from '@/lib/server-queries';
import { MARKETPLACE_URL } from '@/lib/seo';
import JoinEvent from './client';

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const event = await eventInfo(slug);
    if (!event) return { title: 'Event not found · Shelflyd', robots: { index: false } };
    return {
      title: `Sell at ${event.name} · Shelflyd`,
      description: `Apply to sell at ${event.name} with your Shelflyd store.`,
      alternates: { canonical: `${MARKETPLACE_URL}/events/${slug}/join` },
      openGraph: { title: `Sell at ${event.name}`, images: event.bannerUrl ? [event.bannerUrl] : undefined },
    };
  } catch {
    return { title: 'Sell at this event · Shelflyd' };
  }
}

/** The link organisers share with businesses: what the event is, and the way in for existing and new sellers. */
export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <JoinEvent slug={slug} />;
}
