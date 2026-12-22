import JoinGroup from '@/components/storefront/custom-orders/join-group';

export function generateStaticParams() {
  return [];
}

/** An aso-ebi guest link: pick a package, give measurements and join; each guest pays for their own outfit. */
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <JoinGroup token={token} />;
}
