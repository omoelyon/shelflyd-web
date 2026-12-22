import TrackOrder from '@/components/storefront/custom-orders/track-order';

export function generateStaticParams() {
  return [];
}

/** A customer's custom order, from the tailor's link: accept it, pay by transfer, and follow it stage by stage. */
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <TrackOrder token={token} />;
}
