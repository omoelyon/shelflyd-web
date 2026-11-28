'use client';

import { readableTextOn, type CtaSection } from '@/lib/storefront/design';
import { useStorefront } from '../storefront-context';
import SectionLink from './section-link';

/** A brand-colour band with a message and a button. */
export default function Cta({ section }: { section: CtaSection }) {
  const { design } = useStorefront();
  const { heading, text, buttonLabel, buttonLink } = section.props;
  const showButton = !!(buttonLabel.trim() && buttonLink.trim());
  if (!heading.trim() && !text.trim() && !showButton) return null;
  const primary = design.theme.primary;
  const ink = readableTextOn(primary);

  return (
    <section aria-label={heading.trim() || 'Call to action'} className="max-w-7xl mx-auto px-4 pt-10 sm:pt-16">
      <div
        className="relative flex flex-col items-center gap-4 overflow-hidden rounded-2xl px-6 py-12 text-center sm:px-10 sm:py-16"
        // A soft sheen across the brand colour, so the band has depth rather than reading as a flat block.
        style={{ backgroundColor: primary, color: ink, backgroundImage: 'radial-gradient(120% 140% at 15% 0%, rgba(255,255,255,0.22), transparent 55%), radial-gradient(90% 120% at 100% 100%, rgba(0,0,0,0.18), transparent 60%)' }}
      >
        {heading.trim() && <h2 className="text-balance text-2xl font-semibold sm:text-4xl">{heading}</h2>}
        {text.trim() && <p className="max-w-xl opacity-90">{text}</p>}
        {showButton && (
          <SectionLink
            href={buttonLink}
            className="inline-flex h-11 items-center rounded-lg px-6 text-sm font-semibold shadow-sm transition-[opacity,transform,translate,scale,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:opacity-95 hover:shadow-md active:translate-y-0 active:scale-[0.98]"
            style={{ backgroundColor: ink, color: primary }}
          >
            {buttonLabel}
          </SectionLink>
        )}
      </div>
    </section>
  );
}
