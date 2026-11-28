'use client';

import Image from 'next/image';
import { canOptimizeImage } from '@/lib/image';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { readableTextOn, type HeroSection, type HeroStat } from '@/lib/storefront/design';
import { cn } from '@/lib/utils';
import { stagger } from '../motion';
import { useStorefront } from '../storefront-context';
import SectionLink from './section-link';

/** Scrolls to the products on this page (the hero button's default when the seller gave it no link). */
function scrollToProducts() {
  document.getElementById('sf-products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** The hero's button: the seller's link, or a scroll down to the products. */
function HeroButton({ label, link, className, style }: { label: string; link: string; className: string; style?: CSSProperties }) {
  const content = (
    <>
      {label}
      <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1" aria-hidden="true" />
    </>
  );
  return link.trim() ? (
    <SectionLink href={link} className={cn('group', className)} style={style}>
      {content}
    </SectionLink>
  ) : (
    <button type="button" onClick={scrollToProducts} className={cn('group', className)} style={style}>
      {content}
    </button>
  );
}

function Stats({ stats, className, lineColor, labelClass }: { stats: HeroStat[]; className?: string; lineColor: string; labelClass?: string }) {
  if (!stats.length) return null;
  return (
    <dl className={cn('grid gap-4 border-t pt-5', className)} style={{ borderColor: lineColor, gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}>
      {stats.map((s, i) => (
        // The label is the term and the value its description; shown value-first, read label-first.
        <div key={i} className="flex min-w-0 flex-col-reverse justify-end">
          <dt className={cn('mt-1 text-xs leading-snug', labelClass, !s.label && 'sr-only')}>{s.label || s.value}</dt>
          <dd className="text-lg font-semibold leading-tight [overflow-wrap:anywhere] sm:text-2xl" style={{ fontFamily: 'var(--sf-heading-font, var(--font-manrope))' }}>
            {s.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** A photo that falls back to `fallback` if it is missing or fails to load (remembered per URL). */
function HeroPhoto({ src, priority = true, sizes, fallback, children }: { src: string; priority?: boolean; sizes: string; fallback: ReactNode; children?: ReactNode }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src.trim() || failed === src) return <>{fallback}</>;
  return (
    <>
      <Image src={src} alt="" fill sizes={sizes} className="sf-img-in object-cover" unoptimized={!canOptimizeImage(src)} priority={priority} onError={() => setFailed(src)} />
      {children}
    </>
  );
}

export default function Hero({ section }: { section: HeroSection }) {
  const { info, isLoading, design } = useStorefront();
  const primary = design.theme.primary;
  // A banner photo that fails to load falls back to the plain brand-colour banner (remembered per URL).
  const [failedImage, setFailedImage] = useState<string | null>(null);

  if (isLoading) {
    if (section.variant === 'overlay' || section.variant === 'split') return <Skeleton className="h-[30rem] rounded-none" />;
    return section.variant === 'banner' ? (
      <Skeleton className="h-72 rounded-none" />
    ) : (
      <div className="max-w-7xl mx-auto px-4 pt-10">
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    );
  }
  if (!info) return null;

  const { props } = section;
  const heading = props.heading.trim() || info.name;
  const tagline = props.tagline.trim() || info.description || '';
  const location = props.location.trim();
  const eyebrow = props.eyebrow.trim();
  const buttonLabel = props.buttonLabel.trim();
  const headingFont = { fontFamily: 'var(--sf-heading-font, var(--font-manrope))' };

  if (section.variant === 'overlay') {
    // A full-width photo with the words in a brand-coloured panel over it (magazine-cover style).
    const ink = readableTextOn(primary);
    const italic = design.theme.headingFont === 'display';
    return (
      <section aria-label={heading} className="relative isolate overflow-hidden" style={{ backgroundColor: 'var(--sf-footer, #091426)' }}>
        <HeroPhoto
          src={props.image}
          sizes="100vw"
          fallback={
            // No photo: soft pools of the brand colour, so the panel still sits on something designed.
            <div
              className="absolute inset-0"
              aria-hidden="true"
              style={{ background: `radial-gradient(60% 80% at 85% 20%, ${primary}66, transparent 70%), radial-gradient(50% 60% at 10% 90%, ${primary}40, transparent 70%)` }}
            />
          }
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-transparent" aria-hidden="true" />
        </HeroPhoto>
        <div className="relative mx-auto flex min-h-[32rem] max-w-7xl items-end px-4 py-8 sm:min-h-[38rem] sm:items-center sm:py-16">
          <div className="sf-rise w-full max-w-xl p-6 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.45)] sm:p-10" style={{ backgroundColor: primary, color: ink, borderRadius: 'var(--radius)' }}>
            {(eyebrow || props.showOpenBadge) && (
              <div className="flex flex-wrap items-center gap-2">
                {eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.2em] opacity-80">{eyebrow}</p>}
                {props.showOpenBadge && <Badge className="bg-white/90 text-[#0b1220]">Open</Badge>}
              </div>
            )}
            <h1 className={cn('mt-3 text-balance text-4xl font-bold leading-[1.04] sm:text-6xl', italic && 'italic')} style={headingFont}>
              {heading}
            </h1>
            {tagline && (
              <p className="sf-rise mt-4 max-w-md text-base leading-relaxed opacity-85" style={stagger(1)}>
                {tagline}
              </p>
            )}
            {(buttonLabel || location) && (
              <div className="sf-rise mt-6 flex flex-wrap items-center gap-x-5 gap-y-3" style={stagger(2)}>
                {buttonLabel && (
                  <HeroButton
                    label={buttonLabel}
                    link={props.buttonLink}
                    className="inline-flex h-11 items-center gap-2 border-2 border-current px-5 text-xs font-semibold uppercase tracking-[0.14em] transition-[background-color,color] duration-300 hover:bg-[var(--hero-ink)] hover:text-[var(--hero-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
                    style={{ borderRadius: 'var(--radius)', '--hero-ink': ink, '--hero-bg': primary } as CSSProperties}
                  />
                )}
                {location && (
                  <span className="inline-flex items-center gap-1 text-sm opacity-85">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                    {location}
                  </span>
                )}
              </div>
            )}
            <Stats stats={props.stats} className="sf-rise mt-8" lineColor={ink === '#ffffff' ? 'rgba(255,255,255,0.28)' : 'rgba(11,18,32,0.2)'} labelClass="opacity-75" />
          </div>
        </div>
      </section>
    );
  }

  if (section.variant === 'split') {
    // A big headline on the left, the photo bleeding off the right edge.
    const elegant = design.theme.headingFont === 'elegant';
    const initial = heading.trim().charAt(0).toUpperCase();
    return (
      <section aria-label={heading} className="bg-(color:--sf-surface)">
        <div className="grid md:min-h-[36rem] md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <div
            className="order-2 flex flex-col justify-center px-4 py-12 sm:px-8 md:order-1 md:py-16 md:pr-12"
            style={{ paddingLeft: 'max(1rem, calc((100vw - 80rem) / 2 + 1rem))' }}
          >
            {eyebrow && (
              <p className="sf-rise flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-(color:--sf-ink-muted)">
                <span className="h-px w-10" style={{ backgroundColor: primary }} aria-hidden="true" />
                {eyebrow}
              </p>
            )}
            <h1
              className={cn(
                'sf-rise mt-5 text-balance text-5xl leading-[1.02] text-(color:--sf-ink) sm:text-6xl lg:text-7xl',
                elegant ? 'font-medium uppercase tracking-[0.02em]' : 'font-semibold tracking-tight',
              )}
              style={{ ...headingFont, ...stagger(1) }}
            >
              {heading}
            </h1>
            {tagline && (
              <p className="sf-rise mt-5 max-w-md text-base leading-relaxed text-(color:--sf-ink-muted) sm:text-lg" style={stagger(2)}>
                {tagline}
              </p>
            )}
            {(buttonLabel || location || props.showOpenBadge) && (
              <div className="sf-rise mt-8 flex flex-wrap items-center gap-x-5 gap-y-3" style={stagger(3)}>
                {buttonLabel && (
                  <HeroButton
                    label={buttonLabel}
                    link={props.buttonLink}
                    className="inline-flex h-12 items-center gap-2 px-7 text-sm font-semibold shadow-sm transition-[opacity,transform,translate,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{ backgroundColor: primary, color: readableTextOn(primary), borderRadius: 'var(--radius)', outlineColor: primary }}
                  />
                )}
                {props.showOpenBadge && <Badge style={{ backgroundColor: primary, color: readableTextOn(primary) }}>Open</Badge>}
                {location && (
                  <span className="inline-flex items-center gap-1 text-sm text-(color:--sf-ink-muted)">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                    {location}
                  </span>
                )}
              </div>
            )}
            <Stats stats={props.stats} className="sf-rise mt-10 max-w-lg text-(color:--sf-ink)" lineColor="var(--sf-line)" labelClass="text-(color:--sf-ink-muted)" />
          </div>
          <div className="relative order-1 min-h-[20rem] overflow-hidden sm:min-h-[26rem] md:order-2 md:min-h-full">
            <HeroPhoto
              src={props.image}
              sizes="(min-width: 768px) 50vw, 100vw"
              fallback={
                // No photo: the brand colour with the first letter of the name, large, as a monogram.
                <div className="absolute inset-0 flex items-center justify-center" style={{ backgroundColor: primary }} aria-hidden="true">
                  <span className="select-none text-[12rem] font-bold leading-none opacity-20 sm:text-[16rem]" style={{ ...headingFont, color: readableTextOn(primary) }}>
                    {initial}
                  </span>
                </div>
              }
            />
          </div>
        </div>
      </section>
    );
  }

  if (section.variant === 'banner') {
    const hasImage = !!props.image.trim() && failedImage !== props.image;
    const ink = hasImage ? '#ffffff' : readableTextOn(primary);
    return (
      <section aria-label={heading} className="relative flex min-h-[18rem] items-end overflow-hidden sm:min-h-[22rem]" style={{ backgroundColor: primary }}>
        {hasImage ? (
          <>
            <Image src={props.image} alt="" fill sizes="100vw" className="sf-img-in object-cover" unoptimized={!canOptimizeImage(props.image)} priority onError={() => setFailedImage(props.image)} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-black/10" aria-hidden="true" />
          </>
        ) : (
          // No photo: a soft light-to-dark wash so the plain brand colour still looks designed
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-black/20" aria-hidden="true" />
        )}
        <div className="relative mx-auto w-full max-w-7xl px-4 py-10" style={{ color: ink }}>
          <div className="sf-rise flex flex-wrap items-center gap-3">
            <h1 className="text-balance text-4xl font-bold sm:text-5xl">{heading}</h1>
            {props.showOpenBadge && <Badge className="bg-white/90 text-[#0b1220]">Open</Badge>}
          </div>
          {tagline && (
            <div className="sf-rise mt-3" style={stagger(1)}>
              <p className="max-w-xl text-base opacity-90 sm:text-lg">{tagline}</p>
            </div>
          )}
          {location && (
            <div className="sf-rise mt-3" style={stagger(2)}>
              <div className="flex items-center gap-1 text-sm opacity-90">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                <span>{location}</span>
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 pt-10">
      <div
        className="rounded-2xl p-8 flex flex-col sm:flex-row gap-6 items-center sm:items-start"
        style={{ background: `${primary}15` }}
      >
        <div className="flex-1 text-center sm:text-left">
          <div className="sf-rise flex flex-wrap items-center gap-3 justify-center sm:justify-start mb-2">
            <h1 className="text-3xl font-bold">{heading}</h1>
            {props.showOpenBadge && (
              <Badge style={{ backgroundColor: primary, color: readableTextOn(primary) }}>Open</Badge>
            )}
          </div>
          {tagline && <p className="sf-rise text-muted-foreground max-w-xl" style={stagger(1)}>{tagline}</p>}
          {location && (
            <div className="sf-rise flex items-center gap-1 mt-3 text-sm text-muted-foreground justify-center sm:justify-start" style={stagger(2)}>
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>{location}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
