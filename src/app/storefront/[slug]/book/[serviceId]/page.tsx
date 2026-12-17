import BookingFlow from '@/components/storefront/bookings/booking-flow';

/** No service pages are built ahead of time; each is built on its first visit, like the store's other pages. */
export function generateStaticParams() {
  return [];
}

/** Booking one of the store's services: artist and extras, a time, then details and payment. */
export default async function Page({ params }: { params: Promise<{ serviceId: string }> }) {
  const { serviceId } = await params;
  return <BookingFlow serviceId={Number(serviceId)} />;
}
