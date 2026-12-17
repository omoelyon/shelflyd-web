'use client';

import type { ServicesSection } from '@/lib/storefront/design';
import ServicesBlock from '../bookings/services-block';

/** The store's bookable services, placed where the owner put them (renders nothing for stores without bookings). */
export default function Services({ section }: { section: ServicesSection }) {
  const { title, text, showNext } = section.props;
  return <ServicesBlock hasProducts={false} title={title} text={text} variant={section.variant} showNext={showNext} />;
}
