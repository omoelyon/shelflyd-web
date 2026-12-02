import { DESIGN_VERSION, classicDesign, defaultPromo, heroProps, type CollectionItem, type StorefrontDesign, type StorefrontSection } from './design';

/**
 * A ready-made starting point. Applying a template replaces the working design with `build(primary)`, using the
 * seller's own brand colour so the result is already "theirs". The result is an ordinary design document, so
 * everything about it can then be edited.
 */
export interface StorefrontTemplate {
  id: string;
  name: string;
  /** One line shown under the name in the picker. */
  tagline: string;
  /** Who it suits, e.g. "Food, bakes and groceries". */
  bestFor: string;
  build: (primary: string) => StorefrontDesign;
}

// Section builders: stable ids so switching templates keeps the editor's list tidy. Placeholder text is meant to be
// replaced by the seller but reads fine if left in.
const announcement = (text: string): StorefrontSection => ({
  id: 'announcement',
  type: 'announcement',
  variant: 'bar',
  props: { text, link: '' },
});
const info = (address: string, hours: string, phone: string): StorefrontSection => ({
  id: 'info',
  type: 'info',
  variant: 'strip',
  props: { address, hours, phone, email: '' },
});
const collection = (title: string, text = '', buttonLabel = 'Shop now'): CollectionItem => ({ title, text, image: '', buttonLabel, link: '' });
const ticker = (text: string): StorefrontSection => ({ id: 'announcement', type: 'announcement', variant: 'ticker', props: { text, link: '' } });

const about = (body: string): StorefrontSection => ({
  id: 'about',
  type: 'about',
  variant: 'plain',
  props: { title: 'Our story', body },
});

export const TEMPLATES: StorefrontTemplate[] = [
  {
    id: 'classic',
    name: 'Classic',
    tagline: 'Clean and balanced. The storefront every store starts with.',
    bestFor: 'Any kind of store',
    build: (primary) => classicDesign(primary),
  },
  {
    id: 'fresh',
    name: 'Fresh',
    tagline: 'Order-first and friendly, with your hours and location up front.',
    bestFor: 'Food, bakes and groceries',
    build: (primary): StorefrontDesign => ({
      version: DESIGN_VERSION,
      template: 'fresh',
      theme: { primary, radius: 'round', headingFont: 'manrope', bodyFont: 'inter', tone: 'light' },
      header: { variant: 'classic', sticky: true },
      footer: { variant: 'light' },
      seo: classicDesign().seo,
      promo: defaultPromo(),
      pages: {
        ...classicDesign().pages,
        home: {
          sections: [
            announcement('Free delivery on orders over ₦20,000'),
            {
              id: 'hero',
              type: 'hero',
              variant: 'tinted',
              props: heroProps({ tagline: '', showOpenBadge: true, location: 'Your area, Lagos' }),
            },
            info('Your street address, city', 'Mon–Sat 8am–6pm', '0800 000 0000'),
            { id: 'products', type: 'products', variant: 'grid', props: { title: 'Order now', columns: 4, showSearch: true, showSets: true } },
          ],
        },
      },
    }),
  },
  {
    id: 'boutique',
    name: 'Boutique',
    tagline: 'Big photos and quiet type that let the products speak.',
    bestFor: 'Fashion, beauty and gifts',
    build: (primary): StorefrontDesign => ({
      version: DESIGN_VERSION,
      template: 'boutique',
      theme: { primary, radius: 'sharp', headingFont: 'serif', bodyFont: 'inter', tone: 'light' },
      header: { variant: 'centered', sticky: true },
      footer: { variant: 'light' },
      seo: classicDesign().seo,
      promo: defaultPromo(),
      pages: {
        ...classicDesign().pages,
        home: {
          sections: [
            {
              id: 'hero',
              type: 'hero',
              variant: 'banner',
              props: heroProps({ tagline: 'New arrivals every week', showOpenBadge: false, location: '' }),
            },
            { id: 'products', type: 'products', variant: 'portrait', props: { title: 'The collection', columns: 3, showSearch: false, showSets: false } },
            about('Tell shoppers who you are and what makes your pieces different.'),
          ],
        },
      },
    }),
  },
  {
    id: 'market',
    name: 'Market',
    tagline: 'Dense and searchable, built for a big catalogue.',
    bestFor: 'Stores with many products',
    build: (primary): StorefrontDesign => ({
      version: DESIGN_VERSION,
      template: 'market',
      theme: { primary, radius: 'soft', headingFont: 'manrope', bodyFont: 'inter', tone: 'light' },
      header: { variant: 'classic', sticky: true },
      footer: { variant: 'dark' },
      seo: classicDesign().seo,
      promo: defaultPromo(),
      pages: {
        ...classicDesign().pages,
        home: {
          sections: [
            announcement('Welcome! Use the search to find what you need'),
            { id: 'products', type: 'products', variant: 'compact', props: { title: 'All products', columns: 4, showSearch: true, showSets: true } },
            info('Your street address, city', 'Mon–Sat 8am–6pm', '0800 000 0000'),
            about('Tell shoppers who you are and what you sell.'),
          ],
        },
      },
    }),
  },
  {
    id: 'pantry',
    name: 'Pantry',
    tagline: 'Simple and quick to shop: category chips, search and a "+" on every product, in your colours.',
    bestFor: 'Groceries, food, drinks and everyday essentials',
    build: (primary): StorefrontDesign => ({
      version: DESIGN_VERSION,
      template: 'pantry',
      theme: { primary, radius: 'round', headingFont: 'serif', bodyFont: 'manrope', tone: 'warm' },
      header: { variant: 'classic', sticky: true },
      footer: { variant: 'dark' },
      seo: classicDesign().seo,
      promo: defaultPromo(),
      pages: {
        ...classicDesign().pages,
        home: {
          sections: [
            { id: 'categories', type: 'categories', variant: 'chips', props: { title: '', showAll: true } },
            { id: 'products', type: 'products', variant: 'shelf', props: { title: '', columns: 4, showSearch: true, showSets: true } },
            info('Your street address, city', 'Mon–Sat 8am–6pm', '0800 000 0000'),
            about('Tell shoppers who you are and what you stock.'),
          ],
        },
      },
    }),
  },
  {
    id: 'showcase',
    name: 'Showcase',
    tagline: 'A story first, then your best pieces, with reviews to build trust.',
    bestFor: 'Makers, studios and brands',
    build: (primary): StorefrontDesign => ({
      version: DESIGN_VERSION,
      template: 'showcase',
      theme: { primary, radius: 'soft', headingFont: 'serif', bodyFont: 'inter', tone: 'light' },
      header: { variant: 'centered', sticky: true },
      footer: { variant: 'dark' },
      seo: classicDesign().seo,
      promo: defaultPromo(),
      pages: {
        ...classicDesign().pages,
        home: {
          sections: [
            {
              id: 'hero',
              type: 'hero',
              variant: 'banner',
              props: heroProps({ tagline: '', showOpenBadge: false, location: '' }),
            },
            // Renders nothing until the seller picks products in the editor.
            { id: 'featured', type: 'featured', variant: 'portrait', props: { title: 'Featured', productIds: [], columns: 3 } },
            {
              id: 'imageText',
              type: 'imageText',
              variant: 'left',
              props: { heading: 'Made with care', body: 'Tell the story behind what you make and why it matters to you.', image: '', buttonLabel: '', buttonLink: '' },
            },
            {
              id: 'testimonials',
              type: 'testimonials',
              variant: 'cards',
              props: { title: 'What customers say', items: [{ quote: 'Add a kind word from a happy customer here.', name: 'Customer name' }] },
            },
            { id: 'products', type: 'products', variant: 'grid', props: { title: 'Everything', columns: 3, showSearch: true, showSets: false } },
            // No button: a plain "/" link would leave the store on setups without store subdomains.
            {
              id: 'cta',
              type: 'cta',
              variant: 'band',
              props: { heading: 'Ready to order?', text: 'Browse everything and check out in a minute.', buttonLabel: '', buttonLink: '' },
            },
          ],
        },
      },
    }),
  },
  {
    id: 'minimal',
    name: 'Minimal',
    tagline: 'Calm and spacious, with the photos doing the talking.',
    bestFor: 'Small, curated collections',
    build: (primary): StorefrontDesign => ({
      version: DESIGN_VERSION,
      template: 'minimal',
      theme: { primary, radius: 'sharp', headingFont: 'serif', bodyFont: 'inter', tone: 'light' },
      header: { variant: 'centered', sticky: false },
      footer: { variant: 'light' },
      seo: classicDesign().seo,
      promo: defaultPromo(),
      pages: {
        ...classicDesign().pages,
        home: {
          sections: [
            {
              id: 'hero',
              type: 'hero',
              variant: 'tinted',
              props: heroProps({ tagline: '', showOpenBadge: false, location: '' }),
            },
            { id: 'products', type: 'products', variant: 'portrait', props: { title: 'Shop', columns: 4, showSearch: false, showSets: false } },
            { id: 'about', type: 'about', variant: 'plain', props: { title: 'About', body: 'A few words about you and what you make or sell.' } },
          ],
        },
      },
    }),
  },
  {
    id: 'menu',
    name: 'Menu',
    tagline: 'Categories, hours and a clear menu, ready for hungry customers.',
    bestFor: 'Restaurants and caterers',
    build: (primary): StorefrontDesign => ({
      version: DESIGN_VERSION,
      template: 'menu',
      theme: { primary, radius: 'round', headingFont: 'manrope', bodyFont: 'inter', tone: 'light' },
      header: { variant: 'classic', sticky: true },
      footer: { variant: 'dark' },
      seo: classicDesign().seo,
      promo: defaultPromo(),
      pages: {
        ...classicDesign().pages,
        home: {
          sections: [
            announcement('Order ahead and skip the queue'),
            {
              id: 'hero',
              type: 'hero',
              variant: 'tinted',
              props: heroProps({ tagline: '', showOpenBadge: true, location: 'Your area, Lagos' }),
            },
            { id: 'categories', type: 'categories', variant: 'chips', props: { title: '', showAll: true } },
            { id: 'products', type: 'products', variant: 'grid', props: { title: 'Our menu', columns: 3, showSearch: true, showSets: true } },
            info('Your street address, city', 'Mon–Sun 10am–10pm', '0800 000 0000'),
            // Renders nothing until the seller adds profile links.
            {
              id: 'socials',
              type: 'socials',
              variant: 'row',
              props: { title: 'Follow us', instagram: '', facebook: '', tiktok: '', x: '', youtube: '' },
            },
          ],
        },
      },
    }),
  },
  {
    id: 'glow',
    name: 'Glow',
    tagline: 'Dark and luminous, with a magazine-cover welcome and a scrolling ticker.',
    bestFor: 'Beauty, skincare and wellness',
    build: (primary): StorefrontDesign => ({
      version: DESIGN_VERSION,
      template: 'glow',
      theme: { primary, radius: 'sharp', headingFont: 'display', bodyFont: 'inter', tone: 'dark' },
      header: { variant: 'centered', sticky: true },
      footer: { variant: 'dark' },
      seo: classicDesign().seo,
      promo: defaultPromo(),
      pages: {
        ...classicDesign().pages,
        home: {
          sections: [
            ticker('New arrivals every week · Free delivery over ₦50,000 · Kind to your skin'),
            { id: 'hero', type: 'hero', variant: 'overlay', props: heroProps({ eyebrow: 'New collection', buttonLabel: 'Shop the collection', showOpenBadge: false }) },
            {
              id: 'collections',
              type: 'collections',
              variant: 'tiles',
              props: { title: '', items: [collection('New in', 'Just landed this week'), collection('Best sellers', 'The ones everyone comes back for'), collection('Gift sets', 'Ready to wrap and give')] },
            },
            { id: 'products', type: 'products', variant: 'portrait', props: { title: 'The edit', columns: 4, showSearch: false, showSets: false } },
            {
              id: 'testimonials',
              type: 'testimonials',
              variant: 'cards',
              props: { title: 'Loved by our customers', items: [{ quote: 'Add a kind word from a happy customer here.', name: 'Customer name' }] },
            },
            { id: 'cta', type: 'cta', variant: 'band', props: { heading: 'Treat yourself today', text: 'Pick your favourites and check out in a minute.', buttonLabel: '', buttonLink: '' } },
          ],
        },
      },
    }),
  },
  {
    id: 'atelier',
    name: 'Atelier',
    tagline: 'Refined and editorial: a tall headline beside your best photo, then your collections.',
    bestFor: 'Fashion, tailoring and accessories',
    build: (primary): StorefrontDesign => ({
      version: DESIGN_VERSION,
      template: 'atelier',
      theme: { primary, radius: 'sharp', headingFont: 'elegant', bodyFont: 'inter', tone: 'light' },
      header: { variant: 'classic', sticky: true },
      footer: { variant: 'light' },
      seo: classicDesign().seo,
      promo: defaultPromo(),
      pages: {
        ...classicDesign().pages,
        home: {
          sections: [
            { id: 'hero', type: 'hero', variant: 'split', props: heroProps({ eyebrow: 'New season', buttonLabel: 'Shop the collection', showOpenBadge: false }) },
            {
              id: 'collections',
              type: 'collections',
              variant: 'panels',
              props: {
                title: '',
                items: [
                  collection('Ready to wear', 'Pieces you can wear today.', 'View collection'),
                  collection('Made to measure', 'Cut and sewn just for you.', 'Book a fitting'),
                  collection('Accessories', 'The finishing touch.', 'Shop now'),
                ],
              },
            },
            { id: 'products', type: 'products', variant: 'portrait', props: { title: 'The collection', columns: 3, showSearch: false, showSets: false } },
            {
              id: 'imageText',
              type: 'imageText',
              variant: 'right',
              props: { heading: 'Made with care', body: 'Tell the story behind your pieces: the fabrics you choose, how they are made and who they are for.', image: '', buttonLabel: '', buttonLink: '' },
            },
            { id: 'socials', type: 'socials', variant: 'row', props: { title: 'Follow the studio', instagram: '', facebook: '', tiktok: '', x: '', youtube: '' } },
          ],
        },
      },
    }),
  },
  {
    id: 'haven',
    name: 'Haven',
    tagline: 'Warm and calm, with highlights that build trust at a glance.',
    bestFor: 'Home, decor and furniture',
    build: (primary): StorefrontDesign => ({
      version: DESIGN_VERSION,
      template: 'haven',
      theme: { primary, radius: 'round', headingFont: 'display', bodyFont: 'inter', tone: 'warm' },
      header: { variant: 'classic', sticky: true },
      footer: { variant: 'dark' },
      seo: classicDesign().seo,
      promo: defaultPromo(),
      pages: {
        ...classicDesign().pages,
        home: {
          sections: [
            {
              id: 'hero',
              type: 'hero',
              variant: 'split',
              props: heroProps({
                eyebrow: 'Made for slow living',
                buttonLabel: 'Shop now',
                showOpenBadge: false,
                stats: [
                  { value: 'Curated', label: 'Every piece chosen with care' },
                  { value: 'Delivered', label: 'Straight to your door' },
                  { value: 'Secure', label: 'Pay by card or transfer' },
                ],
              }),
            },
            {
              id: 'collections',
              type: 'collections',
              variant: 'tiles',
              props: { title: 'Shop by room', items: [collection('Living room'), collection('Bedroom'), collection('Kitchen and dining')] },
            },
            { id: 'products', type: 'products', variant: 'grid', props: { title: 'Shop the range', columns: 3, showSearch: true, showSets: false } },
            {
              id: 'imageText',
              type: 'imageText',
              variant: 'left',
              props: { heading: 'Pieces that last', body: 'Share what makes your pieces special: the materials, the makers and how they will feel at home.', image: '', buttonLabel: '', buttonLink: '' },
            },
            {
              id: 'testimonials',
              type: 'testimonials',
              variant: 'cards',
              props: { title: 'From happy homes', items: [{ quote: 'Add a kind word from a happy customer here.', name: 'Customer name' }] },
            },
            { id: 'cta', type: 'cta', variant: 'band', props: { heading: 'Need help choosing?', text: 'Send us a message and we will help you find the right piece.', buttonLabel: '', buttonLink: '' } },
          ],
        },
      },
    }),
  },
  {
    id: 'harvest',
    name: 'Harvest',
    tagline: 'Fresh and inviting: delivery news up top, a bold welcome, and ordering made quick.',
    bestFor: 'Farms, groceries and fresh food',
    build: (primary): StorefrontDesign => ({
      version: DESIGN_VERSION,
      template: 'harvest',
      theme: { primary, radius: 'round', headingFont: 'display', bodyFont: 'inter', tone: 'warm' },
      header: { variant: 'classic', sticky: true },
      footer: { variant: 'dark' },
      seo: classicDesign().seo,
      promo: defaultPromo(),
      pages: {
        ...classicDesign().pages,
        home: {
          sections: [
            ticker('Fresh from the farm · Order before 2pm for same-day delivery · Delivery across Lagos'),
            {
              id: 'hero',
              type: 'hero',
              variant: 'overlay',
              props: heroProps({
                eyebrow: 'Fresh this week',
                buttonLabel: 'Order now',
                showOpenBadge: true,
                location: 'Your area, Lagos',
                stats: [
                  { value: 'Fresh', label: 'Picked to order' },
                  { value: 'Same-day', label: 'Delivery in Lagos' },
                  { value: 'Secure', label: 'Pay by card or transfer' },
                ],
              }),
            },
            { id: 'categories', type: 'categories', variant: 'chips', props: { title: '', showAll: true } },
            { id: 'products', type: 'products', variant: 'grid', props: { title: 'Fresh today', columns: 3, showSearch: true, showSets: true } },
            info('Your farm or shop address', 'Mon–Sat 7am–6pm', ''),
            {
              id: 'faq',
              type: 'faq',
              variant: 'list',
              props: {
                title: 'Good to know',
                items: [
                  { question: 'When will my order arrive?', answer: 'Orders placed before 2pm arrive the same day in Lagos. Later orders arrive the next morning.' },
                  { question: 'How is my produce packed?', answer: 'Everything is packed fresh on the day it goes out, so it reaches you at its best.' },
                ],
              },
            },
          ],
        },
      },
    }),
  },
  {
    id: 'zest',
    name: 'Zest',
    tagline: 'Bright and appetising: a friendly headline, round category photos and your menu up front.',
    bestFor: 'Juice bars, cafés and healthy food',
    build: (primary): StorefrontDesign => ({
      version: DESIGN_VERSION,
      template: 'zest',
      theme: { primary, radius: 'round', headingFont: 'friendly', bodyFont: 'inter', tone: 'warm' },
      header: { variant: 'classic', sticky: true },
      footer: { variant: 'dark' },
      seo: classicDesign().seo,
      promo: defaultPromo(),
      pages: {
        ...classicDesign().pages,
        home: {
          sections: [
            ticker('Freshly made every morning · Sugar-free options · Delivery across Lagos'),
            {
              id: 'hero',
              type: 'hero',
              variant: 'split',
              props: heroProps({
                eyebrow: 'Fresh · Healthy · Made to order',
                buttonLabel: 'Order now',
                showOpenBadge: true,
                stats: [
                  { value: 'Fresh', label: 'Made every morning' },
                  { value: 'Sugar-free', label: 'Options on the menu' },
                  { value: 'Fast', label: 'Delivery across Lagos' },
                ],
              }),
            },
            {
              id: 'collections',
              type: 'collections',
              variant: 'circles',
              props: { title: 'What are you craving?', items: [collection('Juices', '', ''), collection('Smoothies', '', ''), collection('Bowls', '', ''), collection('Wraps', '', '')] },
            },
            { id: 'products', type: 'products', variant: 'grid', props: { title: 'Our menu', columns: 4, showSearch: true, showSets: true } },
            {
              id: 'imageText',
              type: 'imageText',
              variant: 'left',
              props: {
                heading: 'Catering for your events',
                body: 'Birthdays, office lunches and parties: build a set once, choose how many, and we will have it ready.',
                image: '',
                buttonLabel: '',
                buttonLink: '',
              },
            },
            {
              id: 'testimonials',
              type: 'testimonials',
              variant: 'cards',
              props: { title: 'Happy customers', items: [{ quote: 'Add a kind word from a happy customer here.', name: 'Customer name' }] },
            },
            info('Your shop address', 'Mon–Sat 8am–7pm', ''),
          ],
        },
      },
    }),
  },
  {
    id: 'grove',
    name: 'Grove',
    tagline: 'Premium and lush: your colour as a deep backdrop, refined type and room for your story.',
    bestFor: 'Premium food, drinks, gifting and wellness',
    build: (primary): StorefrontDesign => ({
      version: DESIGN_VERSION,
      template: 'grove',
      theme: { primary, radius: 'soft', headingFont: 'display', bodyFont: 'inter', tone: 'deep' },
      header: { variant: 'classic', sticky: true },
      footer: { variant: 'dark' },
      seo: classicDesign().seo,
      promo: defaultPromo(),
      pages: {
        ...classicDesign().pages,
        home: {
          sections: [
            ticker('Made fresh every morning · Gift hampers for every occasion · Delivery across Lagos'),
            {
              id: 'hero',
              type: 'hero',
              variant: 'split',
              props: heroProps({
                eyebrow: 'Fresh · Natural · Made with care',
                buttonLabel: 'Explore the menu',
                showOpenBadge: false,
                stats: [
                  { value: 'Fresh', label: 'Made every morning' },
                  { value: 'Natural', label: 'No shortcuts, no fillers' },
                  { value: 'Gifting', label: 'Hampers for every occasion' },
                ],
              }),
            },
            {
              id: 'collections',
              type: 'collections',
              variant: 'circles',
              props: { title: 'Shop by craving', items: [collection('Drinks', '', ''), collection('Meals', '', ''), collection('Hampers', '', ''), collection('Treats', '', '')] },
            },
            { id: 'products', type: 'products', variant: 'grid', props: { title: 'The menu', columns: 4, showSearch: true, showSets: true } },
            {
              id: 'imageText',
              type: 'imageText',
              variant: 'right',
              props: { heading: 'Made fresh, every morning', body: 'Tell shoppers what goes into everything you make, and why it is good for them.', image: '', buttonLabel: '', buttonLink: '' },
            },
            {
              id: 'imageText-events',
              type: 'imageText',
              variant: 'left',
              props: { heading: 'Hampers and events', body: 'Birthdays, weddings and office gifting: build a set once, choose how many, and we will prepare it for the day.', image: '', buttonLabel: '', buttonLink: '' },
            },
            { id: 'cta', type: 'cta', variant: 'band', props: { heading: 'Treat yourself well today', text: 'Order in a minute and pay securely by card or transfer.', buttonLabel: '', buttonLink: '' } },
          ],
        },
      },
    }),
  },
];

/**
 * A plain starting point for sellers who would rather build their own layout: their header, their products (every
 * store needs those) and a footer, in their brand colour. Everything else is added from "Add a section".
 */
export const BLANK_TEMPLATE: StorefrontTemplate = {
  id: 'blank',
  name: 'Start from scratch',
  tagline: 'Just your header, products and footer. Add the sections you want.',
  bestFor: 'Building your own layout',
  build: (primary): StorefrontDesign => ({
    version: DESIGN_VERSION,
    template: 'blank',
    theme: { primary, radius: 'soft', headingFont: 'manrope', bodyFont: 'inter', tone: 'light' },
    header: { variant: 'classic', sticky: true },
    footer: { variant: 'light' },
    seo: classicDesign().seo,
    promo: defaultPromo(),
    pages: {
      ...classicDesign().pages,
      home: {
        sections: [{ id: 'products', type: 'products', variant: 'grid', props: { title: 'Products', columns: 4, showSearch: true, showSets: true } }],
      },
    },
  }),
};

export function getTemplate(id: string): StorefrontTemplate | undefined {
  if (id === BLANK_TEMPLATE.id) return BLANK_TEMPLATE;
  return TEMPLATES.find((t) => t.id === id);
}
