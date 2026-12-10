import type { Tour } from './types';

/**
 * Tours of the seller dashboard. Each starts by itself the first time someone opens the page (not during a new
 * seller's welcome steps), and from Help → Show me around. Steps point at `data-tour` names set on the pages; a step
 * whose element isn't there (hidden on phones, not in this person's role, no data yet) is skipped.
 */
const page = (path: string) => (pathname: string) => pathname === path;

export const SELLER_TOURS: Tour[] = [
  {
    id: 'seller-overview',
    matches: page('/dashboard'),
    auto: true,
    steps: [
      {
        title: 'Welcome to your dashboard',
        body: 'This is where you run your store. Here’s a quick look around: it takes about a minute, and you can see it again any time from Help.',
      },
      {
        target: 'store-link',
        title: 'Your store link',
        body: 'This is your store’s web address. Share it on WhatsApp, Instagram and in your status: it’s how customers find you and buy.',
      },
      {
        target: 'needs-you',
        title: 'Needs you',
        body: 'Anything waiting for you shows here: orders to prepare, bank transfers to confirm, and setup steps you haven’t finished. Check it every day.',
      },
      {
        target: 'nav-products',
        title: 'Products',
        body: 'Add what you sell, with photos and prices. You can change, hide or remove products here too.',
        placement: 'right',
      },
      {
        target: 'nav-orders',
        title: 'Orders',
        body: 'Every order, starting with the ones that need you. Mark them ready for pickup, dispatched or collected.',
        placement: 'right',
      },
      {
        target: 'nav-transfers',
        title: 'Transfers',
        body: 'When a customer pays by bank transfer, they upload their receipt. Confirm it here once you see the money in your bank app.',
        placement: 'right',
      },
      {
        target: 'nav-storefront',
        title: 'Storefront',
        body: 'Pick a template, set your colours and arrange your store’s pages, then publish when you’re happy.',
        placement: 'right',
      },
      {
        target: 'ask-ai',
        title: 'Ask AI',
        body: 'Ask questions about your business, like “How were sales this week?” or “What needs my attention today?”',
      },
      {
        target: 'help',
        title: 'Help is always here',
        body: 'Most pages have their own short tour. Open Help to see it again, or to read the guide for that page.',
      },
    ],
  },
  {
    id: 'seller-products',
    matches: page('/dashboard/products'),
    auto: true,
    steps: [
      {
        target: 'add-product',
        title: 'Add a product',
        body: 'Add photos, a name and a price. Add how many you have too, and Shelflyd keeps count as you sell.',
      },
      {
        target: 'bulk-upload',
        title: 'Lots of products?',
        body: 'Upload them all at once from an Excel, Google Sheets or CSV file. You check every row, and add photos, before anything goes live.',
      },
      {
        target: 'product-menu',
        title: 'Product options',
        body: 'Edit a product’s details and photos, add prices for other units (like a carton), update stock, hide it from your store or delete it.',
        placement: 'left',
      },
    ],
  },
  {
    id: 'seller-orders',
    matches: page('/dashboard/orders'),
    auto: true,
    steps: [
      {
        target: 'order-filters',
        title: 'Find the orders you need',
        body: '“Needs action” shows orders waiting for you. Switch to see orders on the way, completed or cancelled.',
      },
      {
        target: 'order-row',
        title: 'Open an order',
        body: 'See what was bought and the customer’s details, then move it along: mark it ready for pickup, dispatched or completed.',
      },
    ],
  },
  {
    id: 'seller-transfers',
    matches: page('/dashboard/transfers'),
    auto: true,
    steps: [
      {
        target: 'transfer-tabs',
        title: 'Transfers to confirm',
        body: '“To confirm” lists customers who paid your account and sent a receipt. “Recent” shows the ones you’ve already dealt with.',
      },
      {
        target: 'transfer-receipt',
        title: 'Check the receipt, then your bank',
        body: 'Receipts can be faked. Always open your bank app and check the money is really there before you confirm.',
        placement: 'left',
      },
      {
        target: 'transfer-actions',
        title: 'Confirm or reject',
        body: '“Money received” creates the order and sends the customer their receipt. “Not received” cancels it and tells them why.',
      },
    ],
  },
  {
    id: 'seller-inventory',
    matches: page('/dashboard/inventory'),
    auto: true,
    steps: [
      {
        target: 'stock-summary',
        title: 'Your stock at a glance',
        body: 'What your stock is worth, and how many products are out or running low.',
      },
      {
        target: 'stock-filters',
        title: 'What needs reordering',
        body: '“Needs attention” shows products that are out or will run out soon, based on how fast they sell.',
      },
      {
        target: 'change-stock',
        title: 'Change stock',
        body: 'Record new stock when it arrives, or correct the count after a recount, damage or loss.',
        placement: 'left',
      },
    ],
  },
  {
    id: 'seller-storefront',
    matches: page('/dashboard/storefront'),
    auto: true,
    steps: [
      {
        target: 'sf-pages',
        title: 'Your store’s pages',
        body: 'Choose which page to design: your home page, the product page, the cart, or extra pages you add.',
        placement: 'right',
      },
      {
        target: 'sf-template',
        title: 'Start from a template',
        body: 'Pick a ready-made look that suits what you sell. You can change everything afterwards.',
        placement: 'right',
      },
      {
        target: 'sf-brand',
        title: 'Your brand',
        body: 'Set your colour, fonts and style so the store feels like yours.',
        placement: 'right',
      },
      {
        target: 'sf-sections',
        title: 'Sections',
        body: 'Add, reorder and edit the parts of the page: banners, products, about us, reviews, contact details and more.',
        placement: 'right',
      },
      {
        target: 'sf-preview',
        title: 'See it as you go',
        body: 'Your changes show here straight away, exactly as customers will see them.',
        placement: 'left',
      },
      {
        target: 'sf-publish',
        title: 'Save and publish',
        body: '“Save draft” keeps your work private. “Publish” puts it live for customers. Nothing changes on your store until you publish.',
      },
    ],
  },
  {
    id: 'seller-settings',
    matches: page('/dashboard/settings'),
    auto: true,
    steps: [
      {
        target: 'store-details',
        title: 'Store details',
        body: 'Your store’s name, description, logo and colour.',
      },
      {
        target: 'settings-bank-transfer',
        title: 'Bank transfer',
        body: 'The account customers pay into. Customers can’t buy until it’s added, so set it up first.',
      },
      {
        target: 'settings-list',
        title: 'Everything else',
        body: 'Delivery areas, pickup points, invoices and tax, your AI assistant and more. Each has its own page.',
      },
    ],
  },
];
