import GroupCoordinator from '@/components/storefront/custom-orders/group-coordinator';

export function generateStaticParams() {
  return [];
}

/** An aso-ebi coordinator link: who has joined and paid, and the guest link to pass on. */
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <GroupCoordinator token={token} />;
}
