import ManageBooking from '@/components/storefront/bookings/manage-booking';

export function generateStaticParams() {
  return [];
}

/** A customer's booking, from the email link or right after paying: details, add to calendar, move or cancel. */
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <ManageBooking token={token} />;
}
