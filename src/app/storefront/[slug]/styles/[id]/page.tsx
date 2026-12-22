import StyleOrderPage from '@/components/storefront/custom-orders/style-order';

export function generateStaticParams() {
  return [];
}

/** One made-to-measure style: choose an option and a date, give measurements and order it to your size. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <StyleOrderPage id={Number(id)} />;
}
