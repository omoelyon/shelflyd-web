'use client';

import { readableTextOn, type AnnouncementSection } from '@/lib/storefront/design';
import { SfLink } from '../sf-link';
import { useStorefront } from '../storefront-context';
import { storePath } from './section-link';

/** "Free delivery · Handmade | New every Friday" → its separate items, for the ticker. */
export function tickerItems(text: string): string[] {
  return text
    .split(/[·|•]/)
    .map((t) => t.trim())
    .filter(Boolean);
}

/**
 * The message scrolling past in a loop. The strip holds the items twice (the second copy hidden from screen readers)
 * so sliding it by half joins up seamlessly; enough copies are added that it always covers wide screens.
 */
function Ticker({ text }: { text: string }) {
  const items = tickerItems(text);
  const perCopy = Math.max(1, Math.ceil(8 / items.length));
  const run = Array.from({ length: perCopy }, () => items).flat();
  const copy = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {run.map((item, i) => (
        <li key={i} className="flex items-center whitespace-nowrap">
          <span className="px-5">{item}</span>
          <span aria-hidden="true" className="opacity-60">
            ✦
          </span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="sf-marquee-wrap overflow-hidden py-2.5 text-xs font-semibold uppercase tracking-[0.16em]">
      <div className="sf-marquee flex w-max" style={{ '--sf-marquee-duration': `${Math.max(20, run.length * 4)}s` } as React.CSSProperties}>
        {copy(false)}
        {copy(true)}
      </div>
    </div>
  );
}

/** A thin full-width strip in the brand colour for a promo or notice ("Free delivery over ₦20,000"), still or scrolling. */
export default function AnnouncementBar({ section }: { section: AnnouncementSection }) {
  const { design, slug } = useStorefront();
  const { text, link } = section.props;
  if (!text.trim()) return null;
  const style = { backgroundColor: design.theme.primary, color: readableTextOn(design.theme.primary) };
  const ticker = section.variant === 'ticker';
  const content = ticker ? <Ticker text={text} /> : <span className="font-medium">{text}</span>;
  const className = ticker ? 'block' : 'block px-4 py-2 text-center text-sm';
  if (!link.trim()) {
    return (
      <div className={className} style={style}>
        {content}
      </div>
    );
  }
  const external = /^https?:\/\//i.test(link);
  return external ? (
    <a href={link} target="_blank" rel="noopener noreferrer" className={`${className} transition-opacity duration-200 hover:opacity-90`} style={style}>
      {content}
    </a>
  ) : (
    <SfLink href={storePath(slug, link)} className={`${className} transition-opacity duration-200 hover:opacity-90`} style={style}>
      {content}
    </SfLink>
  );
}
