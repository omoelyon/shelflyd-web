'use client';

import Image from 'next/image';
import type { TeamSection } from '@/lib/storefront/design';
import { canOptimizeImage } from '@/lib/image';
import { useStoreServices } from '../bookings/use-store-services';

/** The people customers can book (from Bookings › Team), with photo, role and a line about them. */
export default function Team({ section }: { section: TeamSection }) {
  const { staff } = useStoreServices();
  const { title, text } = section.props;
  if (staff.length === 0) return null;
  return (
    <section aria-label={title || 'Meet the team'} className="mx-auto max-w-6xl px-4 pt-10 sm:pt-14">
      <h2 className="text-2xl font-bold sm:text-3xl">{title.trim() || 'Meet the team'}</h2>
      {text.trim() && <p className="mt-1 max-w-2xl text-muted-foreground">{text}</p>}
      <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {staff.map((m) => (
          <li key={m.id} className="flex flex-col items-center text-center">
            <span className="relative block h-24 w-24 overflow-hidden rounded-full bg-muted ring-4 ring-background sm:h-28 sm:w-28">
              {m.photo ? (
                <Image src={m.photo} alt="" fill sizes="112px" unoptimized={!canOptimizeImage(m.photo)} className="object-cover" />
              ) : (
                <span aria-hidden="true" className="flex h-full w-full items-center justify-center text-2xl font-bold text-muted-foreground">
                  {m.name.charAt(0).toUpperCase()}
                </span>
              )}
            </span>
            <span className="mt-3 font-semibold">{m.name}</span>
            {m.role && <span className="text-sm text-muted-foreground">{m.role}</span>}
            {m.bio && <span className="mt-1 line-clamp-3 text-sm text-muted-foreground">{m.bio}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
