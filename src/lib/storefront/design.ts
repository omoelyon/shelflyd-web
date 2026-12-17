/**
 * The storefront design document: everything that makes one business's storefront look the way it does.
 * Templates, "customise a template" and "build from scratch" are all just different starting documents for
 * this one shape, so there is a single renderer and a single editor. The backend validates the same shape
 * (StorefrontDesignValidator) — keep the two in step and bump DESIGN_VERSION when it changes incompatibly.
 *
 * A business with no saved design renders CLASSIC, which reproduces the storefront as it always looked.
 */

export const DESIGN_VERSION = 1;

export type RadiusKey = 'sharp' | 'soft' | 'round';
/**
 * display: a bold, characterful serif (Fraunces). elegant: a light, refined serif that suits capitals (Cormorant).
 * friendly: a bold, rounded-feeling modern sans (Bricolage Grotesque) for fresh, casual brands.
 */
export type FontKey = 'manrope' | 'inter' | 'serif' | 'display' | 'elegant' | 'friendly';
/** The page background and text colours: white, a warm cream, dark, or a deep shade of the brand colour. */
export type ToneKey = 'light' | 'warm' | 'dark' | 'deep';
export type HeaderVariant = 'classic' | 'centered';
export type FooterVariant = 'dark' | 'light';

export interface StorefrontTheme {
  /** Brand colour (#rrggbb). Buttons, badges, links and accents derive from it. */
  primary: string;
  radius: RadiusKey;
  headingFont: FontKey;
  bodyFont: FontKey;
  tone: ToneKey;
}

export interface StorefrontHeader {
  variant: HeaderVariant;
  sticky: boolean;
}

export interface StorefrontFooter {
  variant: FooterVariant;
}

// ─── Sections ────────────────────────────────────────────────────────────────

interface SectionBase {
  /** Stable id within the design (used as the React key and by the editor). */
  id: string;
  hidden?: boolean;
}

export interface AnnouncementSection extends SectionBase {
  type: 'announcement';
  /** bar: one centred line. ticker: the message scrolls past; "·" or "|" splits it into separate items. */
  variant: 'bar' | 'ticker';
  props: { text: string; link: string };
}

/** A short highlight in the hero ("Same-day" / "Delivery in Lagos"). */
export interface HeroStat {
  value: string;
  label: string;
}

export interface HeroSection extends SectionBase {
  type: 'hero';
  /**
   * tinted: soft brand-coloured card (the classic look). banner: full-width image or brand colour with large text.
   * overlay: a full-width photo with the words in a brand-coloured panel on top. split: a big headline beside a photo.
   */
  variant: 'tinted' | 'banner' | 'overlay' | 'split';
  props: {
    /** Falls back to the business name. */
    heading: string;
    /** Falls back to the business description. */
    tagline: string;
    /** Banner image URL; empty = a brand-colour banner. */
    image: string;
    showOpenBadge: boolean;
    /** Shown with a pin icon when not empty (e.g. "Yaba, Lagos"). */
    location: string;
    /** A small line above the heading ("New season"). Overlay and split only. */
    eyebrow: string;
    /** Overlay and split only. An empty link scrolls to the products on the page. */
    buttonLabel: string;
    buttonLink: string;
    /** Up to 3 highlights under the words. Overlay and split only. */
    stats: HeroStat[];
  };
}

/** Every hero field, filled with defaults; pass the ones that differ. */
export function heroProps(patch: Partial<HeroSection['props']> = {}): HeroSection['props'] {
  return { heading: '', tagline: '', image: '', showOpenBadge: true, location: '', eyebrow: '', buttonLabel: '', buttonLink: '', stats: [], ...patch };
}

export interface ProductsSection extends SectionBase {
  type: 'products';
  /**
   * grid: image-led cards with description and price (the classic look). portrait: tall 3:4 photos with just the
   * name and price, no card chrome (fashion/beauty). compact: small dense cards for catalogues with many products.
   * shelf: calm cards with the product on a soft tile, its size, the price and a quick "+" to add (groceries, food).
   */
  variant: 'grid' | 'portrait' | 'compact' | 'shelf';
  props: { title: string; columns: 3 | 4; showSearch: boolean; showSets: boolean };
}

export interface AboutSection extends SectionBase {
  type: 'about';
  variant: 'plain';
  props: { title: string; body: string };
}

export interface InfoSection extends SectionBase {
  type: 'info';
  variant: 'strip';
  props: { address: string; hours: string; phone: string; email: string };
}

/** A hand-picked row of products (the seller chooses which, up to 12). */
export interface FeaturedSection extends SectionBase {
  type: 'featured';
  variant: 'grid' | 'portrait' | 'compact' | 'shelf';
  props: { title: string; productIds: number[]; columns: 3 | 4 };
}

/** Category chips that filter the products section on the same page. Needs a products section on that page. */
export interface CategoriesSection extends SectionBase {
  type: 'categories';
  variant: 'chips';
  props: { title: string; showAll: boolean };
}

/** A photo next to a heading, a few lines and an optional button. */
export interface ImageTextSection extends SectionBase {
  type: 'imageText';
  variant: 'left' | 'right';
  props: { heading: string; body: string; image: string; buttonLabel: string; buttonLink: string };
}

export interface GalleryImage {
  url: string;
  caption: string;
}
export interface GallerySection extends SectionBase {
  type: 'gallery';
  variant: 'grid';
  props: { title: string; images: GalleryImage[] };
}

export interface FaqItem {
  question: string;
  answer: string;
}
export interface FaqSection extends SectionBase {
  type: 'faq';
  variant: 'list';
  props: { title: string; items: FaqItem[] };
}

export interface Testimonial {
  quote: string;
  name: string;
}
export interface TestimonialsSection extends SectionBase {
  type: 'testimonials';
  variant: 'cards';
  props: { title: string; items: Testimonial[] };
}

/** A coloured band with a heading, a line of text and a button. */
export interface CtaSection extends SectionBase {
  type: 'cta';
  variant: 'band';
  props: { heading: string; text: string; buttonLabel: string; buttonLink: string };
}

/** One tile in a collections section: a photo, a name, a line and a button. */
export interface CollectionItem {
  title: string;
  text: string;
  image: string;
  buttonLabel: string;
  /** A store path or https link; empty = the tile scrolls to the products on the page. */
  link: string;
}

/**
 * Up to 4 collections side by side. tiles: photos with the words on top. panels: a row of text panels, the second in
 * the brand colour. circles: round photos with the name underneath, like a menu's categories.
 */
export interface CollectionsSection extends SectionBase {
  type: 'collections';
  variant: 'tiles' | 'panels' | 'circles';
  props: { title: string; items: CollectionItem[] };
}

/** Links to the business's social profiles (https URLs). */
export interface SocialsSection extends SectionBase {
  type: 'socials';
  variant: 'row';
  props: { title: string; instagram: string; facebook: string; tiktok: string; x: string; youtube: string };
}

/**
 * The store's bookable services (stores that take bookings). list: grouped rows with price and length. tiles: photo
 * cards. showNext adds each service's next open time.
 */
export interface ServicesSection extends SectionBase {
  type: 'services';
  variant: 'list' | 'tiles';
  props: { title: string; text: string; showNext: boolean };
}

/** The people customers can book, from the store's Team in Bookings. */
export interface TeamSection extends SectionBase {
  type: 'team';
  variant: 'row';
  props: { title: string; text: string };
}

/** "Join the list": visitors leave their email (and phone, if asked) to hear about offers and new dates. */
export interface JoinSection extends SectionBase {
  type: 'join';
  variant: 'band';
  props: { heading: string; text: string; buttonLabel: string; askPhone: boolean };
}

export type StorefrontSection =
  | AnnouncementSection
  | HeroSection
  | ProductsSection
  | AboutSection
  | InfoSection
  | FeaturedSection
  | CategoriesSection
  | ImageTextSection
  | GallerySection
  | FaqSection
  | TestimonialsSection
  | CtaSection
  | SocialsSection
  | CollectionsSection
  | ServicesSection
  | TeamSection
  | JoinSection;
export type SectionType = StorefrontSection['type'];

export interface StorefrontDesign {
  version: number;
  /** Which template this started from (informational; the document itself is the source of truth). */
  template: string;
  theme: StorefrontTheme;
  header: StorefrontHeader;
  footer: StorefrontFooter;
  /** How the store appears in search results and when its link is shared (all optional; falls back to the business's own details). */
  seo: StorefrontSeo;
  pages: StorefrontPages;
  /** A popup shown over the store as shoppers arrive (a sale, a new collection), until they close it. Off by default. */
  promo: StorefrontPromo;
}

export type PromoFrequency = 'once' | 'day' | 'week';

export interface StorefrontPromo {
  enabled: boolean;
  /** https picture across the top of the popup; empty = no picture. */
  image: string;
  heading: string;
  body: string;
  /** A discount code shoppers can copy; empty = none. Letters, numbers, dashes, underscores. */
  code: string;
  buttonText: string;
  /** Where the button goes: a store path (/products, /p/<page>) or an https link; empty = the button just closes it. */
  link: string;
  /** The home page only, or every store page (never the cart or checkout). */
  showOn: 'home' | 'all';
  /** After a shopper closes it: show again only when the promo changes, the next day, or the next week. */
  frequency: PromoFrequency;
  /** YYYY-MM-DD (Lagos), inclusive; empty = no limit. */
  startsAt: string;
  endsAt: string;
}

export const PROMO_LIMITS = { heading: 80, body: 240, code: 30, buttonText: 30 } as const;

export function defaultPromo(): StorefrontPromo {
  return { enabled: false, image: '', heading: '', body: '', code: '', buttonText: 'Shop now', link: '', showOn: 'home', frequency: 'day', startsAt: '', endsAt: '' };
}

/** Today's date in Lagos as YYYY-MM-DD (promo dates are Lagos dates). */
export function lagosToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** Whether the promo should be shown at all today: switched on, has something to show, and within its dates. */
export function promoIsLive(promo: StorefrontPromo, today: string = lagosToday()): boolean {
  if (!promo.enabled || (!promo.heading.trim() && !promo.image.trim())) return false;
  if (promo.startsAt && today < promo.startsAt) return false;
  if (promo.endsAt && today > promo.endsAt) return false;
  return true;
}

/** A short fingerprint of what the promo says, so a changed promo shows again even to shoppers who closed the old one. */
export function promoSignature(promo: StorefrontPromo): string {
  const text = [promo.image, promo.heading, promo.body, promo.code, promo.buttonText, promo.link].join('|');
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (Math.imul(31, h) + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

const PROMO_WAIT_MS: Record<PromoFrequency, number> = { once: Infinity, day: 24 * 3600_000, week: 7 * 24 * 3600_000 };

/** Whether a shopper who closed this promo (`dismissed`, from their browser) should see it again now. */
export function promoDue(promo: StorefrontPromo, dismissed: { sig: string; at: number } | null, now: number = Date.now()): boolean {
  if (!dismissed || dismissed.sig !== promoSignature(promo)) return true;
  return now - dismissed.at >= PROMO_WAIT_MS[promo.frequency];
}

export interface StorefrontSeo {
  /** Page title in search results and browser tabs (<= 60). Empty = the business name. */
  title: string;
  /** The line under the title in search results and shared links (<= 160). Empty = the business description. */
  description: string;
  /** The picture shown when the link is shared (an https URL). Empty = the business logo. */
  image: string;
}

/** The product page: photo beside the details (split) or a big photo above them (stacked). */
export interface ProductPageSettings {
  layout: 'split' | 'stacked';
  imageRatio: 'square' | 'portrait' | 'wide';
}

/** The cart: a full page (as always), or a side drawer that slides in when the shopper adds something. */
export interface CartSettings {
  style: 'page' | 'drawer';
  /** A short note shown at the top of the cart, e.g. "Delivery takes 1–2 days". */
  message: string;
}

/** An extra page the seller adds (About, Delivery, FAQ…), built from the same sections as the home page. */
export interface CustomPage {
  /** URL part: /storefront/<slug>/p/<id>. Lower-case letters, digits and dashes. */
  id: string;
  title: string;
  /** Show a link to this page in the header. */
  showInNav: boolean;
  sections: StorefrontSection[];
}

export interface StorefrontPages {
  home: { sections: StorefrontSection[] };
  product: ProductPageSettings;
  cart: CartSettings;
  custom: CustomPage[];
}

/** Which page the editor/preview is looking at: the home page, or a custom page by id. */
export type PageKey = 'home' | `custom:${string}`;

export const MAX_CUSTOM_PAGES = 5;

/** The sections of a page of the design (empty for a custom page that no longer exists). */
export function sectionsForPage(d: StorefrontDesign, page: PageKey): StorefrontSection[] {
  if (page === 'home') return d.pages.home.sections;
  return d.pages.custom.find((p) => `custom:${p.id}` === page)?.sections ?? [];
}

// ─── Classic: the storefront as it was before designs existed ────────────────

export const DEFAULT_PRIMARY = '#16a34a';

export function classicDesign(primary: string = DEFAULT_PRIMARY): StorefrontDesign {
  return {
    version: DESIGN_VERSION,
    template: 'classic',
    theme: { primary, radius: 'soft', headingFont: 'manrope', bodyFont: 'inter', tone: 'light' },
    header: { variant: 'classic', sticky: true },
    footer: { variant: 'dark' },
    seo: { title: '', description: '', image: '' },
    pages: {
      home: {
        sections: [
          { id: 'hero', type: 'hero', variant: 'tinted', props: heroProps() },
          { id: 'products', type: 'products', variant: 'grid', props: { title: 'Products', columns: 4, showSearch: true, showSets: true } },
        ],
      },
      product: { layout: 'split', imageRatio: 'square' },
      cart: { style: 'page', message: '' },
      custom: [],
    },
    promo: defaultPromo(),
  };
}

// ─── Reading a design defensively ────────────────────────────────────────────

const HEX = /^#[0-9a-fA-F]{6}$/;
const RADII: RadiusKey[] = ['sharp', 'soft', 'round'];
const FONTS: FontKey[] = ['manrope', 'inter', 'serif', 'display', 'elegant', 'friendly'];
const TONES: ToneKey[] = ['light', 'warm', 'dark', 'deep'];

const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

function normalizeSection(raw: unknown, index: number): StorefrontSection | null {
  const s = obj(raw);
  const props = obj(s.props);
  const id = str(s.id) || `section-${index}`;
  const hidden = s.hidden === true ? true : undefined;
  switch (s.type) {
    case 'announcement':
      return {
        id,
        hidden,
        type: 'announcement',
        variant: oneOf(s.variant, ['bar', 'ticker'] as const, 'bar'),
        props: { text: str(props.text), link: str(props.link) },
      };
    case 'hero':
      return {
        id,
        hidden,
        type: 'hero',
        variant: oneOf(s.variant, ['tinted', 'banner', 'overlay', 'split'] as const, 'tinted'),
        props: {
          heading: str(props.heading),
          tagline: str(props.tagline),
          image: str(props.image),
          showOpenBadge: bool(props.showOpenBadge, true),
          location: str(props.location),
          eyebrow: str(props.eyebrow),
          buttonLabel: str(props.buttonLabel),
          buttonLink: str(props.buttonLink),
          stats: Array.isArray(props.stats)
            ? props.stats
                .map((i) => ({ value: str(obj(i).value), label: str(obj(i).label) }))
                .filter((i) => i.value)
                .slice(0, 3)
            : [],
        },
      };
    case 'products':
      return {
        id,
        hidden,
        type: 'products',
        variant: oneOf(s.variant, ['grid', 'portrait', 'compact', 'shelf'] as const, 'grid'),
        props: {
          title: str(props.title, 'Products'),
          columns: props.columns === 3 ? 3 : 4,
          showSearch: bool(props.showSearch, true),
          showSets: bool(props.showSets, true),
        },
      };
    case 'about':
      return { id, hidden, type: 'about', variant: 'plain', props: { title: str(props.title, 'About us'), body: str(props.body) } };
    case 'info':
      return {
        id,
        hidden,
        type: 'info',
        variant: 'strip',
        props: { address: str(props.address), hours: str(props.hours), phone: str(props.phone), email: str(props.email) },
      };
    case 'featured':
      return {
        id,
        hidden,
        type: 'featured',
        variant: oneOf(s.variant, ['grid', 'portrait', 'compact', 'shelf'] as const, 'grid'),
        props: {
          title: str(props.title, 'Featured'),
          productIds: Array.isArray(props.productIds)
            ? props.productIds.filter((n): n is number => typeof n === 'number' && Number.isFinite(n)).slice(0, 12)
            : [],
          columns: props.columns === 3 ? 3 : 4,
        },
      };
    case 'categories':
      return { id, hidden, type: 'categories', variant: 'chips', props: { title: str(props.title), showAll: bool(props.showAll, true) } };
    case 'imageText':
      return {
        id,
        hidden,
        type: 'imageText',
        variant: oneOf(s.variant, ['left', 'right'] as const, 'left'),
        props: {
          heading: str(props.heading),
          body: str(props.body),
          image: str(props.image),
          buttonLabel: str(props.buttonLabel),
          buttonLink: str(props.buttonLink),
        },
      };
    case 'gallery':
      return {
        id,
        hidden,
        type: 'gallery',
        variant: 'grid',
        props: {
          title: str(props.title),
          images: Array.isArray(props.images)
            ? props.images
                .map((i) => ({ url: str(obj(i).url), caption: str(obj(i).caption) }))
                .filter((i) => i.url)
                .slice(0, 8)
            : [],
        },
      };
    case 'faq':
      return {
        id,
        hidden,
        type: 'faq',
        variant: 'list',
        props: {
          title: str(props.title, 'Questions'),
          items: Array.isArray(props.items)
            ? props.items
                .map((i) => ({ question: str(obj(i).question), answer: str(obj(i).answer) }))
                .filter((i) => i.question)
                .slice(0, 10)
            : [],
        },
      };
    case 'testimonials':
      return {
        id,
        hidden,
        type: 'testimonials',
        variant: 'cards',
        props: {
          title: str(props.title, 'What customers say'),
          items: Array.isArray(props.items)
            ? props.items
                .map((i) => ({ quote: str(obj(i).quote), name: str(obj(i).name) }))
                .filter((i) => i.quote)
                .slice(0, 6)
            : [],
        },
      };
    case 'cta':
      return {
        id,
        hidden,
        type: 'cta',
        variant: 'band',
        props: { heading: str(props.heading), text: str(props.text), buttonLabel: str(props.buttonLabel), buttonLink: str(props.buttonLink) },
      };
    case 'socials':
      return {
        id,
        hidden,
        type: 'socials',
        variant: 'row',
        props: {
          title: str(props.title),
          instagram: str(props.instagram),
          facebook: str(props.facebook),
          tiktok: str(props.tiktok),
          x: str(props.x),
          youtube: str(props.youtube),
        },
      };
    case 'collections':
      return {
        id,
        hidden,
        type: 'collections',
        variant: oneOf(s.variant, ['tiles', 'panels', 'circles'] as const, 'tiles'),
        props: {
          title: str(props.title),
          items: Array.isArray(props.items)
            ? props.items
                .map((i) => {
                  const o = obj(i);
                  return { title: str(o.title), text: str(o.text), image: str(o.image), buttonLabel: str(o.buttonLabel), link: str(o.link) };
                })
                .filter((i) => i.title || i.image)
                .slice(0, 4)
            : [],
        },
      };
    case 'services':
      return {
        id,
        hidden,
        type: 'services',
        variant: oneOf(s.variant, ['list', 'tiles'] as const, 'list'),
        props: { title: str(props.title, 'Book an appointment'), text: str(props.text), showNext: bool(props.showNext, true) },
      };
    case 'team':
      return { id, hidden, type: 'team', variant: 'row', props: { title: str(props.title, 'Meet the team'), text: str(props.text) } };
    case 'join':
      return {
        id,
        hidden,
        type: 'join',
        variant: 'band',
        props: {
          heading: str(props.heading, 'Join the list'),
          text: str(props.text),
          buttonLabel: str(props.buttonLabel, 'Join'),
          askPhone: bool(props.askPhone, false),
        },
      };
    default:
      return null; // an unknown section type (e.g. from a newer version) is skipped, never crashes the page
  }
}

/**
 * Turns whatever the server sent into a complete, safe design. Anything missing or unrecognised falls back to
 * Classic's values; `fallbackPrimary` is the business's own theme colour so an unsaved store keeps its colour.
 */
export function normalizeDesign(raw: unknown, fallbackPrimary?: string | null): StorefrontDesign {
  const base = classicDesign(fallbackPrimary && HEX.test(fallbackPrimary) ? fallbackPrimary : DEFAULT_PRIMARY);
  if (!raw || typeof raw !== 'object') return base;
  const d = obj(raw);
  const theme = obj(d.theme);
  const header = obj(d.header);
  const footer = obj(d.footer);
  const seo = obj(d.seo);
  const promo = obj(d.promo);
  const dateOrEmpty = (v: unknown): string => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
  const rawPages = obj(d.pages);
  const normalizeList = (raw: unknown): StorefrontSection[] =>
    Array.isArray(raw) ? raw.map(normalizeSection).filter((x): x is StorefrontSection => x !== null) : [];
  const rawSections = obj(rawPages.home).sections;
  const sections = Array.isArray(rawSections) ? normalizeList(rawSections) : base.pages.home.sections;
  const product = obj(rawPages.product);
  const cart = obj(rawPages.cart);
  const custom: CustomPage[] = Array.isArray(rawPages.custom)
    ? rawPages.custom
        .map((raw): CustomPage | null => {
          const p = obj(raw);
          const id = str(p.id);
          if (!/^[a-z0-9-]{1,30}$/.test(id)) return null;
          return { id, title: str(p.title, id), showInNav: bool(p.showInNav, true), sections: normalizeList(p.sections) };
        })
        .filter((p): p is CustomPage => p !== null)
        .slice(0, MAX_CUSTOM_PAGES)
    : [];
  return {
    version: DESIGN_VERSION,
    template: str(d.template, 'classic'),
    theme: {
      primary: typeof theme.primary === 'string' && HEX.test(theme.primary) ? theme.primary : base.theme.primary,
      radius: oneOf(theme.radius, RADII, base.theme.radius),
      headingFont: oneOf(theme.headingFont, FONTS, base.theme.headingFont),
      bodyFont: oneOf(theme.bodyFont, FONTS, base.theme.bodyFont),
      tone: oneOf(theme.tone, TONES, base.theme.tone),
    },
    header: { variant: oneOf(header.variant, ['classic', 'centered'] as const, 'classic'), sticky: bool(header.sticky, true) },
    footer: { variant: oneOf(footer.variant, ['dark', 'light'] as const, 'dark') },
    seo: { title: str(seo.title), description: str(seo.description), image: str(seo.image) },
    pages: {
      home: { sections },
      product: {
        layout: oneOf(product.layout, ['split', 'stacked'] as const, 'split'),
        imageRatio: oneOf(product.imageRatio, ['square', 'portrait', 'wide'] as const, 'square'),
      },
      cart: { style: oneOf(cart.style, ['page', 'drawer'] as const, 'page'), message: str(cart.message) },
      custom,
    },
    promo: {
      enabled: bool(promo.enabled, false),
      image: /^https:\/\//.test(str(promo.image)) || str(promo.image).startsWith('/') ? str(promo.image) : '',
      heading: str(promo.heading),
      body: str(promo.body),
      code: str(promo.code),
      buttonText: str(promo.buttonText, 'Shop now'),
      link: str(promo.link),
      showOn: oneOf(promo.showOn, ['home', 'all'] as const, 'home'),
      frequency: oneOf(promo.frequency, ['once', 'day', 'week'] as const, 'day'),
      startsAt: dateOrEmpty(promo.startsAt),
      endsAt: dateOrEmpty(promo.endsAt),
    },
  };
}

// ─── Theme → CSS ─────────────────────────────────────────────────────────────

/** Black or white, whichever is readable on top of `hex` (WCAG relative luminance). */
export function readableTextOn(hex: string): '#ffffff' | '#0b1220' {
  if (!HEX.test(hex)) return '#ffffff';
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.4 ? '#0b1220' : '#ffffff';
}

export const RADIUS_REM: Record<RadiusKey, string> = { sharp: '0.125rem', soft: '0.625rem', round: '1.25rem' };

/**
 * Heading/body font stacks. All but "serif" (a system stack) are loaded by the app's root layout; Fraunces and
 * Cormorant aren't preloaded, so their files only download on a page that uses them.
 */
export const FONT_STACKS: Record<FontKey, string> = {
  manrope: 'var(--font-manrope), system-ui, sans-serif',
  inter: 'var(--font-inter), system-ui, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  display: 'var(--font-fraunces), Georgia, serif',
  elegant: 'var(--font-cormorant), Georgia, "Times New Roman", serif',
  friendly: 'var(--font-bricolage), system-ui, sans-serif',
};

/** The colours of a page tone. */
export interface TonePalette {
  bg: string;
  surface: string;
  ink: string;
  inkMuted: string;
  line: string;
  footer: string;
  /** Soft fills (chips, image placeholders). */
  muted: string;
  /** Border colour for cards and inputs (may be translucent). */
  border: string;
}

/** `a` blended towards `b` by `t` (0 = all a, 1 = all b), as #rrggbb. */
function mixHex(a: string, b: string, t: number): string {
  const ch = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  return `#${[1, 3, 5]
    .map((i) => Math.round(ch(a, i) * (1 - t) + ch(b, i) * t).toString(16).padStart(2, '0'))
    .join('')}`;
}

const STATIC_TONES: Record<Exclude<ToneKey, 'deep'>, TonePalette> = {
  light: { bg: '#f8f9ff', surface: '#ffffff', ink: '#091426', inkMuted: '#64748b', line: '#e2e8f0', footer: '#091426', muted: '#eff4ff', border: 'rgba(9, 20, 38, 0.08)' },
  warm: { bg: '#f6efe4', surface: '#fffaf2', ink: '#2b2118', inkMuted: '#77675a', line: '#e8dccb', footer: '#2b2118', muted: '#efe5d6', border: 'rgba(43, 33, 24, 0.12)' },
  dark: { bg: '#121110', surface: '#1b1a18', ink: '#f4efe8', inkMuted: '#a8a29e', line: '#2f2c29', footer: '#0a0908', muted: '#26241f', border: 'rgba(255, 255, 255, 0.10)' },
};

/**
 * The colours of a tone. "deep" is built from the brand colour: a rich, very dark shade of it for the page (a green
 * brand gets a forest backdrop, a blue one deep navy), with cream text, so the brand colour itself glows on top.
 */
export function tonePalette(tone: ToneKey, primary: string): TonePalette {
  if (tone !== 'deep') return STATIC_TONES[tone];
  const base = HEX.test(primary) ? primary : DEFAULT_PRIMARY;
  const night = '#050605';
  const ink = '#f5f1e6';
  const bg = mixHex(base, night, 0.86);
  return {
    bg,
    surface: mixHex(base, night, 0.8),
    ink,
    inkMuted: mixHex(ink, bg, 0.35),
    line: mixHex(base, night, 0.7),
    footer: mixHex(base, night, 0.91),
    muted: mixHex(base, night, 0.74),
    border: 'rgba(245, 241, 230, 0.12)',
  };
}

/**
 * The brand colour for small accents shared with the marketplace (the "Build a set" pieces, cart notes). Those parts
 * fall back to Shelflyd's blue outside a store; inside one they take the store's colour, softened to suit the tone.
 */
function accentVars(tone: ToneKey, primary: string): Record<string, string> {
  const dark = tone === 'dark' || tone === 'deep';
  return {
    '--sf-accent': primary,
    '--sf-accent-fg': readableTextOn(primary),
    // Links and icons: the brand colour, nudged towards the page's text colour so it stays readable on any tone.
    '--sf-accent-text': `color-mix(in srgb, ${primary} 80%, ${dark ? '#ffffff' : '#000000'})`,
    '--sf-accent-soft': dark ? `color-mix(in srgb, ${primary} 16%, transparent)` : `color-mix(in srgb, ${primary} 10%, #ffffff)`,
    '--sf-accent-soft-hover': dark ? `color-mix(in srgb, ${primary} 26%, transparent)` : `color-mix(in srgb, ${primary} 18%, #ffffff)`,
    '--sf-accent-line': `color-mix(in srgb, ${primary} 35%, transparent)`,
    '--sf-accent-ink': dark ? `color-mix(in srgb, ${primary} 35%, #ffffff)` : `color-mix(in srgb, ${primary} 55%, #000000)`,
  };
}

/**
 * Page colours as CSS variables. The --sf-* names are the storefront's own (page, header, footer); the rest override
 * the app's shared colour names so cards, inputs, dialogs and muted text inside the store follow the tone too. Light
 * keeps the app's own values, so a light store looks exactly as stores always have.
 */
function toneVars(tone: ToneKey, primary: string): Record<string, string> {
  const p = tonePalette(tone, primary);
  const own = { '--sf-bg': p.bg, '--sf-surface': p.surface, '--sf-ink': p.ink, '--sf-ink-muted': p.inkMuted, '--sf-line': p.line, '--sf-footer': p.footer };
  if (tone === 'light') return own;
  return {
    ...own,
    '--background': p.bg,
    '--foreground': p.ink,
    '--card': p.surface,
    '--card-foreground': p.ink,
    '--popover': p.surface,
    '--popover-foreground': p.ink,
    '--muted': p.muted,
    '--muted-foreground': p.inkMuted,
    '--accent': p.muted,
    '--accent-foreground': p.ink,
    '--border': p.border,
    '--input': tone === 'warm' ? 'rgba(43, 33, 24, 0.16)' : 'rgba(255, 255, 255, 0.14)',
  };
}

/**
 * The CSS custom properties a design sets. They are applied on <html> (not a wrapper) so dialogs and sheets,
 * which render in a portal outside the storefront, pick up the same colours as the page.
 */
export function themeCssVars(theme: StorefrontTheme): Record<string, string> {
  return {
    '--primary': theme.primary,
    '--primary-foreground': readableTextOn(theme.primary),
    '--ring': theme.primary,
    '--sidebar-primary': theme.primary,
    '--sidebar-ring': theme.primary,
    '--radius': RADIUS_REM[theme.radius],
    '--sf-heading-font': FONT_STACKS[theme.headingFont],
    '--sf-body-font': FONT_STACKS[theme.bodyFont],
    ...toneVars(theme.tone, theme.primary),
    ...accentVars(theme.tone, theme.primary),
  };
}
