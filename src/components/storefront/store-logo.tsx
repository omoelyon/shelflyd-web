'use client';

import Image from 'next/image';
import { Store } from 'lucide-react';
import { canOptimizeImage } from '@/lib/image';
import { readableTextOn } from '@/lib/storefront/design';
import { cn } from '@/lib/utils';

/** "Kemi Bakes" → "KB": what a store without a logo shows in its colour. */
function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('');
}

/**
 * A store's logo at a small fixed size. Uploaded logos are resized for the slot (not the full original file on every
 * page); a store without one gets its initials in its own colour, drawn here rather than fetched from another site.
 */
export default function StoreLogo({ logo, name, primary, size, className }: {
  logo?: string | null;
  name?: string | null;
  primary: string;
  size: number;
  className?: string;
}) {
  // The API fills in a ui-avatars.com picture for stores without a logo: draw those initials here instead (no
  // request to another site).
  if (logo && !/^https:\/\/ui-avatars\.com\//.test(logo)) {
    return (
      <Image
        src={logo}
        alt={name ?? ''}
        width={size}
        height={size}
        sizes={`${size}px`}
        className={cn('shrink-0 object-cover', className)}
        style={{ width: size, height: size }}
        unoptimized={!canOptimizeImage(logo)}
      />
    );
  }
  const text = name ? initials(name) : '';
  return (
    <span
      aria-hidden="true"
      className={cn('flex shrink-0 items-center justify-center font-bold', className)}
      style={{ width: size, height: size, backgroundColor: primary, color: readableTextOn(primary), fontSize: Math.round(size * 0.4) }}
    >
      {text || <Store style={{ width: size * 0.55, height: size * 0.55 }} />}
    </span>
  );
}
