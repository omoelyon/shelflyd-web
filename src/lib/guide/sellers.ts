import type { GuideBook } from './types';

/**
 * The seller guide. Written from the dashboard (src/app/(dashboard)/dashboard/**) and the services behind it, for the
 * features switched on in production in December 2026: bank transfer is the main way buyers pay (card payments are
 * off), AI, Build with AI and custom domains are on, courier delivery and ID checks are off. When a switch changes,
 * update the article it affects. Article slugs are linked from the dashboard's Help button
 * (src/components/features/guide/help-link.tsx), so don't rename them without updating that map.
 */
export const SELLER_GUIDE: GuideBook = {
  key: 'sellers',
  title: 'Selling on Shelflyd',
  summary: 'For business owners and their teams: open your store, add products, get paid, handle orders and grow.',
  groups: ['Start here', 'Products', 'Getting paid', 'Orders and delivery', 'Your website', 'Running your business'],
  articles: [
    // ── Start here ────────────────────────────────────────────────────────────────────────────────────────────────
    {
      slug: 'getting-started',
      group: 'Start here',
      title: 'Open your store',
      summary: 'Create your account, register your business and make your first sale in three steps.',
      sections: [
        {
          heading: 'Create your seller account',
          blocks: [
            { steps: [
              'Go to shelflyd.com and click **Sell on Shelflyd**.',
              'Enter your name, email, phone number and a password.',
              'Under **Register Your Business**, enter your **Business Name** and choose your store’s web address. Click **Register Business**.',
            ] },
            { p: 'Your store opens straight away at **your-name.shelflyd.shop**. You’ll get an email confirming it’s live. Shelflyd is free to use for now.' },
            { warn: 'Choose your web address carefully: it can’t be changed later. Use lowercase letters, numbers and hyphens, e.g. “amaka-bakes”. You can change your business name any time.' },
            { p: 'Each account has one store. To open a second store, use a different email address.' },
          ],
        },
        {
          heading: 'Three steps to your first sale',
          blocks: [
            { p: 'Right after registering, Shelflyd walks you through three steps. You can skip any step and come back later.' },
            { steps: [
              '**Add a product**: a photo, a name and a price is enough to start.',
              '**Let customers pay you**: add the bank account customers should transfer to.',
              '**Share your link**: send your store link on WhatsApp, Instagram or wherever your customers are.',
            ] },
            { tip: 'Until you’ve added a product and your bank details, customers can see your store but can’t buy. If you stop part-way, Shelflyd sends you up to two reminder emails with a button straight to the next step.' },
          ],
        },
        {
          heading: 'Finding your way around',
          blocks: [
            { p: 'Your dashboard is at **app.shelflyd.com**. Sign in with the email and password you signed up with.' },
            { terms: [
              { term: 'Overview', meaning: 'Today at a glance, your store link to share, and **Needs you**: orders to prepare, transfers to confirm and setup steps left.' },
              { term: 'Products, Inventory', meaning: 'What you sell and how much you have.' },
              { term: 'Orders, Transfers', meaning: 'What customers bought, and payments to confirm.' },
              { term: 'Storefront, Build with AI', meaning: 'How your store looks.' },
              { term: 'Payments, Earnings, Analytics, Finance', meaning: 'Money in, money out, and how the business is doing.' },
              { term: 'Team, Settings', meaning: 'Who helps you, and how your store works.' },
            ] },
            { tip: 'Click **Help** at the top of any dashboard page to open the guide for that page.' },
          ],
        },
        {
          heading: 'Signed in with the wrong account?',
          blocks: [
            { p: 'If the dashboard asks you to register a business you already have, you’re probably signed in with a different email. The register page shows which account you’re using. Click **Sign out and use another account** and sign in with the email you opened the store with.' },
          ],
        },
      ],
    },
    {
      slug: 'verify-your-store',
      group: 'Start here',
      title: 'Verify your account',
      summary: 'Confirm your email so customers and Shelflyd can reach you.',
      sections: [
        {
          heading: 'Confirming your email',
          blocks: [
            { steps: [
              'Go to **Verify your account** (from **Needs you** on Overview, or the link in your emails).',
              'Click **Send code**. A 6-digit code is emailed to you.',
              'Enter the code and click **Confirm**.',
            ] },
            { p: 'Codes work for 10 minutes. If you get it wrong 5 times, send a new one. You can send a new code after a minute.' },
            { p: 'Confirming your phone by text message is coming soon.' },
          ],
        },
      ],
    },

    // ── Products ──────────────────────────────────────────────────────────────────────────────────────────────────
    {
      slug: 'add-products',
      group: 'Products',
      title: 'Add and edit products',
      summary: 'Photos, prices, units, categories, and hiding or removing a product.',
      sections: [
        {
          heading: 'Adding a product',
          blocks: [
            { steps: [
              'Go to **Products** and click **Add product**.',
              'Add up to 5 **Photos** (5 MB each). The first one is the cover; you can reorder them.',
              'Enter the **Product name** and, if you like, a **Category** and **Description**.',
              'Enter the **Price** in naira and how it’s **Sold per** (piece, kg, bag, carton, pack…).',
              'Enter how many you have **In stock**, or leave it blank if you don’t count stock.',
              'Click **Publish product**. It’s in your store straight away.',
            ] },
            { tip: 'Add **What it costs you** too. Only you see it, and it lets Shelflyd show your profit on each sale and the value of your stock.' },
            { p: 'Bright, clear photos on a plain background sell best. The preview on the right shows how the product will look in your store.' },
          ],
        },
        {
          heading: 'Adding many products at once',
          blocks: [
            { p: 'Got a price list? Go to **Products** and click **Upload a spreadsheet**.' },
            { steps: [
              'Click **Download the template**, or use your own sheet with columns named Product name, Price, Sold per, In stock, Cost price, Category, Description and Photos. Only name and price are required.',
              'For photos, either put links to photos that are already online in the **Photos** column (up to 5, separated by commas), or add them on the next screen.',
              'Fill in one product per row, in Excel or Google Sheets.',
              'Upload the file (Excel or CSV), or copy the cells and paste them in.',
              'Check the rows. Anything to fix is marked in red; you can correct it right there or remove the row. Tap the photo box on a row to add its photos.',
              'Click **Add products**. They all go live together, or none do if something still needs fixing.',
            ] },
            { tip: 'You can upload up to 500 products at a time. New categories are created for you; check the list shown before adding, in case one is a typo.' },
            { p: 'Photo links must open the picture itself (it usually ends in .jpg, .png or .webp), not a web page or a post. The photo is shown straight from that site, so if it’s removed there it disappears from your store too. A link that doesn’t show a picture is marked on its row.' },
          ],
        },
        {
          heading: 'Selling in more than one unit',
          blocks: [
            { p: 'If you sell the same thing by the piece and by the carton, open the product’s **…** menu and choose **Prices**, then **Add New Price**. Enter the unit and its price, and how many of the smaller unit make up the bigger one. Stock is counted in the smaller unit, so it stays right whichever way people buy.' },
            { p: 'Sizes and colours as separate choices aren’t available yet. For now, add each size or colour as its own product.' },
          ],
        },
        {
          heading: 'Editing, hiding and removing',
          blocks: [
            { p: 'Open a product’s **…** menu on the **Products** page:' },
            { terms: [
              { term: 'Edit', meaning: 'Change the name, photos, description, category, cost or status.' },
              { term: 'Update stock', meaning: 'Add new stock or correct the count. See **Stock and inventory**.' },
              { term: 'Hide from store', meaning: 'Takes it off your store without deleting it. Use **Show in store** to bring it back.' },
              { term: 'Delete', meaning: 'Removes it for good. Past orders aren’t affected.' },
            ] },
          ],
        },
        {
          heading: 'Product status',
          blocks: [
            { terms: [
              { term: 'In Stock', meaning: 'Can be bought.' },
              { term: 'Low Stock', meaning: '5 or fewer left. Can still be bought.' },
              { term: 'Out of Stock', meaning: 'Can’t be bought. Set automatically when the last one sells (you’re emailed), and cleared when you add stock.' },
              { term: 'Coming Soon', meaning: 'Shows in your store but can’t be bought yet. Only you can change it.' },
            ] },
          ],
        },
        {
          heading: 'Categories',
          blocks: [
            { p: 'Categories are shared across Shelflyd so shoppers can browse by them. Pick the closest one, or click **New category** if nothing fits.' },
          ],
        },
      ],
    },
    {
      slug: 'stock',
      group: 'Products',
      title: 'Stock and inventory',
      summary: 'Track what you have, see what’s running out, and record deliveries and losses.',
      sections: [
        {
          heading: 'The Inventory page',
          blocks: [
            { p: '**Inventory** (called **Stock** on your phone) shows every product you track, how fast it sells and how long it will last.' },
            { list: [
              '**Stock value (at cost)**: what your stock cost you, for products with a cost price.',
              '**Out of stock** and **Running low**: products to reorder. Running low means about a week left at the rate it sells; critical means 3 days or less.',
              '**Slow movers**: no sale in 30 days.',
              '**History**: every change to stock, and why.',
            ] },
          ],
        },
        {
          heading: 'Changing stock',
          blocks: [
            { p: 'Click **Change stock** on a product, then:' },
            { terms: [
              { term: 'More stock arrived', meaning: 'Enter how many came in and what they cost. Shelflyd adds them and updates your average cost.' },
              { term: 'Correct the count', meaning: 'Enter how many you really have and why: a recount, damaged, expired, lost or stolen, used as samples, or other.' },
            ] },
            { p: 'Stock goes down by itself when an order is paid, and back up if you cancel an order.' },
            { tip: 'If you don’t want to count something (made-to-order items, services), choose **Sell without tracking stock**. Customers can then order any quantity.' },
          ],
        },
      ],
    },

    // ── Getting paid ──────────────────────────────────────────────────────────────────────────────────────────────
    {
      slug: 'get-paid',
      group: 'Getting paid',
      title: 'Let customers pay you',
      summary: 'Add your bank details so customers can pay you by bank transfer.',
      sections: [
        {
          heading: 'How customers pay',
          blocks: [
            { p: 'Customers pay you by **bank transfer**, straight into your own bank account. At checkout they see your account details, make the transfer, and upload their receipt. You check your bank and confirm the money arrived. The money never passes through Shelflyd, and Shelflyd takes no fee on transfers.' },
          ],
        },
        {
          heading: 'Adding your bank details',
          blocks: [
            { steps: [
              'Go to **Settings** and choose **Bank transfer**.',
              'Turn on **Accept bank transfers**.',
              'Enter your **Bank**, **Account number** and **Account name**, exactly as they appear on your account.',
              'Add a **Note for shoppers** if you like, e.g. “Use your order name as the narration.”',
              'Save.',
            ] },
            { warn: 'Double-check your account number. Shelflyd shows customers exactly what you type, so a mistake sends their money to the wrong account.' },
          ],
        },
        {
          heading: 'Card payments',
          blocks: [
            { p: 'Card, bank app and USSD payments through Paystack are coming. When they’re switched on, you’ll add a **Payout account** under **Settings**, and Shelflyd will send your share of each card payment to it automatically. Shelflyd takes nothing from your orders. Paystack charges a small fee on each card payment, and you choose who pays it under **Settings → Card payment fees**: your customers (added at checkout, so you get your full price) or you (customers pay exactly your price, and the fee comes out of what you get).' },
          ],
        },
      ],
    },
    {
      slug: 'confirm-transfers',
      group: 'Getting paid',
      title: 'Confirm bank transfers',
      summary: 'Check your bank, then confirm or reject each customer’s transfer.',
      sections: [
        {
          heading: 'When a customer pays',
          blocks: [
            { p: 'When a customer uploads a transfer receipt, you get an email (“Check your account: ₦… transfer from …”) and a number appears next to **Transfers** in your menu. The order isn’t created until you confirm the money arrived.' },
          ],
        },
        {
          heading: 'Confirming',
          blocks: [
            { steps: [
              'Open your bank app and look for the transfer: the right amount, from the customer.',
              'In your dashboard, go to **Transfers** and open **To confirm**.',
              'Compare the card (amount, customer, receipt) with what you see in your bank.',
              'If the money is there, click **Money received**. The order is created, the stock is taken and the customer gets their receipt.',
              'If it isn’t, click **Not received** and say why. The customer is emailed your reason and gets their cart back to try again.',
            ] },
            { warn: 'Only confirm when you can see the money in your bank app. Receipts can be faked: never confirm from the receipt alone.' },
            { tip: 'Confirm quickly. The customer waits for your confirmation before their order goes ahead.' },
          ],
        },
      ],
    },
    {
      slug: 'earnings',
      group: 'Getting paid',
      title: 'Earnings, payments and reports',
      summary: 'See what you’ve sold, your profit, your expenses, and download reports.',
      sections: [
        {
          heading: 'Where to look',
          blocks: [
            { terms: [
              { term: 'Earnings', meaning: 'Total earned, this month, the last 30 days, and what you earned on each order. The owner can **Export CSV**.' },
              { term: 'Payments', meaning: 'Every payment attempt, including ones that weren’t finished, with what you get from each.' },
              { term: 'Analytics', meaning: 'Sales over 7, 30 or 90 days, orders by status, and product visits. Called **Insights** on your phone.' },
              { term: 'Finance', meaning: 'Profit and loss, your expenses, and downloadable reports.' },
            ] },
          ],
        },
        {
          heading: 'Profit and expenses',
          blocks: [
            { p: 'On **Finance**, add your business costs under **Expenses** (rent, transport, data…) with **Add expense**. **Profit & loss** then shows what you really made.' },
            { tip: 'Profit needs your cost prices. If you see “Profit figures are incomplete”, add **What it costs you** to your products.' },
          ],
        },
        {
          heading: 'Reports',
          blocks: [
            { p: 'Under **Finance → Reports**, download spreadsheets (CSV) of your sales, payouts and fees, stock movements, stock value and expenses. They’re useful for your accountant and for tax.' },
          ],
        },
      ],
    },

    // ── Orders and delivery ───────────────────────────────────────────────────────────────────────────────────────
    {
      slug: 'orders',
      group: 'Orders and delivery',
      title: 'Handle orders',
      summary: 'Prepare, hand over or deliver, and cancel an order when you need to.',
      sections: [
        {
          heading: 'When an order comes in',
          blocks: [
            { p: 'You’re emailed for every new order, and it appears under **Orders** with the filter **Needs action**. Open it to see the items, any notes, and whether the customer chose delivery or pickup.' },
            { tip: 'Orders tagged **Stock short** were paid for after you ran out. Prepare them if you can get the stock; otherwise cancel and refund.' },
          ],
        },
        {
          heading: 'Pickup orders',
          blocks: [
            { steps: [
              'When the order is ready, click **Mark ready for pickup**, then **Yes, notify the buyer**. The customer is emailed a pickup pass with a 6-digit code and QR code.',
              'When they come to collect, ask for the code. Enter it under **Buyer here to collect?** and click **Confirm handover**.',
            ] },
            { warn: 'Anyone with the pickup code can collect the order. Check the code before you hand anything over.' },
          ],
        },
        {
          heading: 'Delivery orders',
          blocks: [
            { steps: [
              'When the order leaves, click **Mark dispatched**. The customer is emailed that it’s on its way.',
              'When it’s delivered, click **Mark completed**.',
            ] },
            { p: 'Orders only move forward, so check before you click.' },
          ],
        },
        {
          heading: 'Order statuses',
          blocks: [
            { terms: [
              { term: 'Processing', meaning: 'Paid. Prepare it.' },
              { term: 'Ready for pickup', meaning: 'Waiting for the customer to collect.' },
              { term: 'Dispatched', meaning: 'On its way to the customer.' },
              { term: 'Completed', meaning: 'Delivered or collected.' },
              { term: 'Cancelled', meaning: 'Cancelled, and the stock put back.' },
            ] },
          ],
        },
        {
          heading: 'Cancelling an order',
          blocks: [
            { p: 'You can cancel while an order is still Processing. Open it, click **Cancel order**, then **Cancel order and refund**. The items go back into stock and the customer is emailed.' },
            { warn: 'For orders paid by bank transfer, you refund the customer yourself: transfer their money back from your bank. Shelflyd can’t refund money it never received.' },
            { p: 'For orders paid by card, the customer is refunded automatically. If your share of that payment was already paid into your bank, you repay the refund, including Paystack’s card fee (Paystack keeps it on a refund): it comes out of your next card sales on its own. Anything still owed after 14 days must be paid by transfer, and your store takes no new orders until it is. You can see what’s owed under **Payments → Refund repayments**.' },
          ],
        },
        {
          heading: 'Receipts, invoices and delivery notes',
          blocks: [
            { p: 'Under **Documents** on any order you can open a **Receipt**, **Invoice**, **Delivery note** (no prices, for the person delivering) or, for cancelled orders, a **Credit note**. Each opens ready to print or save as a PDF.' },
          ],
        },
      ],
    },
    {
      slug: 'delivery-and-pickup',
      group: 'Orders and delivery',
      title: 'Delivery and pickup',
      summary: 'Set where you deliver and what it costs, and where customers can collect.',
      sections: [
        {
          heading: 'Delivery areas',
          blocks: [
            { steps: [
              'Go to **Settings** and choose **Delivery areas**.',
              'Click **Add Location**, enter the area (e.g. “Lekki Phase 1”) and your **Delivery Fee**.',
              'Add as many areas as you deliver to.',
            ] },
            { p: 'Customers choose their area at checkout and pay your fee with their order. You keep the whole delivery fee and arrange the delivery yourself.' },
          ],
        },
        {
          heading: 'Pickup',
          blocks: [
            { p: 'On the same page, fill in your **Pickup Address**: where customers collect from, with a contact name and phone number.' },
            { p: 'If you have more than one place customers can collect from, go to **Settings → Pickup points** and click **Add station** for each, with its address, collection hours and a note. Customers then choose one at checkout.' },
          ],
        },
      ],
    },
    {
      slug: 'invoices-and-tax',
      group: 'Orders and delivery',
      title: 'Invoices and tax details',
      summary: 'Put your registered name, TIN and VAT on your receipts and invoices.',
      sections: [
        {
          heading: 'Setting up your documents',
          blocks: [
            { p: 'Go to **Settings → Invoicing and tax**. What you enter appears on every receipt, invoice, delivery note and credit note. A sample on the right updates as you type.' },
            { list: [
              '**Registered business name**: your CAC name. If it’s different from your store name, documents show both.',
              '**Tax Identification Number (TIN)**.',
              '**Business address**, **Phone on documents**, **Email on documents**.',
              '**I am registered for VAT** and your **VAT rate** (7.5% in Nigeria).',
              'A **Note at the foot of documents**, e.g. your returns policy or bank details.',
            ] },
            { tip: 'VAT is shown as already included in your prices, never added on top. Set your prices with VAT included.' },
          ],
        },
      ],
    },

    // ── Your website ──────────────────────────────────────────────────────────────────────────────────────────────
    {
      slug: 'your-website',
      group: 'Your website',
      title: 'Design your store',
      summary: 'Pick a template, set your colours and fonts, add sections and publish.',
      sections: [
        {
          heading: 'Your store’s address',
          blocks: [
            { p: 'Your store lives at **your-name.shelflyd.shop**, and your products also appear on the Shelflyd marketplace at shelflyd.com. Until you publish a design, your store uses the Classic look.' },
          ],
        },
        {
          heading: 'Using the editor',
          blocks: [
            { steps: [
              'Go to **Storefront**.',
              'Under **Template**, pick a look that suits what you sell (Fresh, Boutique, Market, Pantry, Glow…). Switching template replaces your home page sections.',
              'Under **Brand**, set your colour, fonts, light or dark, and corner style.',
              'Add, remove and reorder sections: banners, products, about us, contact and hours, photo gallery, reviews, questions and answers, social links and more.',
              'Click **Save draft** to keep your work, and **Publish** to make it live.',
            ] },
            { p: 'Besides the home page you can style the **Product page** and **Cart**, and add up to 5 extra pages (e.g. About, Delivery info).' },
            { tip: 'Want a second opinion before going live? Save a draft, then choose **Share a draft preview** from the **…** menu to get a private link.' },
            { warn: '**Reset to Classic** deletes your design, including the live one, and can’t be undone.' },
          ],
        },
        {
          heading: 'Promo popup',
          blocks: [
            { p: 'Under **Promo popup**, show shoppers an offer when they arrive, on the home page or every page. Choose how often it comes back: the next day, the next week, or only when you change it.' },
          ],
        },
      ],
    },
    {
      slug: 'build-with-ai',
      group: 'Your website',
      title: 'Build with AI',
      summary: 'Let Shelflyd’s AI build your store and add your products for you.',
      sections: [
        {
          heading: 'What you get',
          blocks: [
            { p: 'Tell us about your business, send your price list and photos, and the AI designs your store, writes it in your voice and adds your products. It takes a few minutes.' },
            { terms: [
              { term: 'Starter, ₦25,000', meaning: 'Up to 25 products, your website written in your voice, and 1 round of AI changes.' },
              { term: 'Pro, ₦50,000', meaning: 'Up to 80 products, everything in Starter, and 3 rounds of AI changes.' },
            ] },
            { p: 'It’s a one-off payment. After it’s built, you can change anything yourself (words, colours, photos, products and prices) for free.' },
          ],
        },
        {
          heading: 'How it works',
          blocks: [
            { steps: [
              'Go to **Build with AI** and choose a package.',
              'Pick your colour and template.',
              'Tell us what you sell, and type your price list or upload up to 5 photos of your menu or price list.',
              'Upload up to 20 product photos.',
              'Optionally add your social links, opening hours, delivery details, and how you want your website to look.',
              'Pay Shelflyd by bank transfer using the reference shown, then upload your receipt.',
            ] },
            { p: 'The build starts once Shelflyd confirms your payment. You can leave the page while it works; come back to **Build with AI** to see progress.' },
          ],
        },
        {
          heading: 'Review and publish',
          blocks: [
            { p: 'When it’s ready, your new products stay hidden until you publish. Use **Preview my shop**, **Edit the design** and **Check products and prices** to look it over. Use **Ask the AI for changes** for your rounds of changes, then click **Publish my shop**.' },
            { tip: 'Publish from the Build with AI page, not the Storefront editor, so your products go live with the design.' },
            { p: 'If a build stops part-way, click **Try again**. It’s free.' },
          ],
        },
      ],
    },
    {
      slug: 'custom-domain',
      group: 'Your website',
      title: 'Use your own domain',
      summary: 'Show your store at your own address, like www.yourbusiness.com.',
      sections: [
        {
          heading: 'Buy a domain through Shelflyd',
          blocks: [
            { steps: [
              'Go to **Settings → Custom domain** and choose **Buy a domain**.',
              'Search for the name you want (.com, .shop, .store, .online, .co, .net or .org).',
              'Pay the price shown in naira. Shelflyd registers the domain and connects it to your store for you.',
            ] },
            { p: 'Domains are registered for one year. Contact Shelflyd about renewing, or to change a domain you bought here.' },
          ],
        },
        {
          heading: 'Connect a domain you already own',
          blocks: [
            { steps: [
              'Go to **Settings → Custom domain** and choose **Use a domain you already own**.',
              'Enter your domain. Shelflyd shows two records to add where you bought it (e.g. Namecheap, GoDaddy, Whogohost).',
              'Add the TXT record to **prove the domain is yours**.',
              'Add the CNAME (or A) record to **point the domain at Shelflyd**.',
            ] },
            { p: 'Shelflyd checks every few minutes and sets up the secure padlock (https) itself. Changes can take a few hours to spread across the internet.' },
          ],
        },
        {
          heading: 'Good to know',
          blocks: [
            { list: [
              'Each store can have one domain.',
              'Your shelflyd.shop address keeps working.',
              'If you remove your domain, your store goes back to its shelflyd.shop address.',
            ] },
          ],
        },
      ],
    },

    // ── Running your business ─────────────────────────────────────────────────────────────────────────────────────
    {
      slug: 'ai-assistant',
      group: 'Running your business',
      title: 'AI assistants and credit',
      summary: 'Let shoppers order by chat, ask questions about your business, and top up AI credit.',
      sections: [
        {
          heading: 'Two assistants',
          blocks: [
            { terms: [
              { term: 'Shopping assistant', meaning: 'An **Ask** button on your store. Shoppers ask about your products and can order by chatting. Turn it on or off under **Settings → AI assistant and credit**.' },
              { term: 'Business assistant', meaning: 'The **Ask AI** button at the top of your dashboard. Ask things like “How were sales this week?” or “What needs my attention today?”' },
            ] },
          ],
        },
        {
          heading: 'AI credit',
          blocks: [
            { p: 'The assistants use prepaid AI credit. Every store gets ₦500 free to start. A typical reply costs about ₦10–20. Credit doesn’t expire.' },
            { p: 'To top up, go to **Settings → AI assistant and credit** and choose an amount (₦2,000, ₦5,000, ₦10,000, ₦25,000 or your own). You pay Shelflyd by bank transfer and the credit is added once Shelflyd confirms it.' },
            { tip: 'When your credit reaches ₦0 the assistants pause, but your store keeps working as normal.' },
          ],
        },
      ],
    },
    {
      slug: 'team',
      group: 'Running your business',
      title: 'Add your team',
      summary: 'Invite staff and choose what each person can see and do.',
      sections: [
        {
          heading: 'Inviting someone',
          blocks: [
            { steps: [
              'Go to **Team** and click **Invite someone**.',
              'Enter their email and choose a role.',
              'They get an email invite, valid for 7 days. You can **Resend email**, **Copy invite link** or **Cancel invite**.',
            ] },
          ],
        },
        {
          heading: 'Roles',
          blocks: [
            { p: 'Every store starts with two roles you can change:' },
            { terms: [
              { term: 'Manager', meaning: 'Can do everything, except payouts, billing and AI credit, which always stay with the owner.' },
              { term: 'Staff', meaning: 'Sees and fulfils orders, adds and edits products, and changes stock.' },
            ] },
            { p: 'Click **New role** to make your own, e.g. a cashier who only fulfils orders. Pick from permissions such as seeing sales and money, cancelling and refunding orders, designing the storefront, managing the team, and using the business assistant. Team members only see the pages their role allows.' },
            { tip: 'Order and transfer emails go to the owner only. Share what needs doing with your team, or give a trusted manager access to **Orders**.' },
          ],
        },
      ],
    },
    {
      slug: 'event-markets',
      group: 'Running your business',
      title: 'Sell at events',
      summary: 'Apply to sell at fairs and markets, choose what you bring, and hand over orders at your stand.',
      sections: [
        {
          heading: 'Applying',
          blocks: [
            { p: 'Event organisers share an **Apply to sell** link. Open it and click **Continue to apply** (or sign in first).' },
            { steps: [
              'Add a note for the organisers if you like (stall size, power needs…).',
              'Agree that the organisers can see your store and contact details and your event sales.',
              'Click **Apply to sell**. The organisers reply by email.',
            ] },
            { p: 'Only the store owner can apply. Your events are under **Events** in your dashboard.' },
          ],
        },
        {
          heading: 'Getting ready',
          blocks: [
            { p: 'Once approved, your store shows in the event’s market when it’s ready to sell: at least one product and your bank details added. The **Ready for the market?** checklist on your event page shows what’s missing.' },
            { p: 'Under **Products at the event**, untick anything you aren’t bringing. It stays in your store but won’t show in the event market.' },
          ],
        },
        {
          heading: 'Orders at the event',
          blocks: [
            { p: 'Shoppers can order ahead and choose to collect at your stand on an event day. Your event page groups those orders by day (**Collect on …**), so you know what to bring. At the stand, hand over with the pickup code, exactly like a normal pickup order.' },
          ],
        },
      ],
    },
    {
      slug: 'settings',
      group: 'Running your business',
      title: 'Settings and your plan',
      summary: 'Store details, your logo, and what Shelflyd costs.',
      sections: [
        {
          heading: 'Store details',
          blocks: [
            { p: 'Under **Settings** you can change your business name, description, colour and logo. If you haven’t uploaded a logo, Shelflyd makes a simple one from your name. Upload your own any time.' },
            { p: 'The other settings each have their own guide: bank transfer, delivery areas, pickup points, invoicing and tax, AI assistant and credit, and custom domain.' },
          ],
        },
        {
          heading: 'What Shelflyd costs',
          blocks: [
            { p: 'Shelflyd is free for now: no monthly fee, and no fee on bank transfer sales. You only pay for extras you choose: Build with AI, a domain, and AI credit beyond the free starter credit.' },
            { p: 'If Shelflyd starts charging for a plan, it will appear under **Settings → Subscription**.' },
          ],
        },
      ],
    },
    {
      slug: 'common-questions',
      group: 'Running your business',
      title: 'Common questions',
      summary: 'Quick answers to what sellers ask most.',
      sections: [
        {
          heading: 'Questions',
          blocks: [
            { terms: [
              { term: 'Customers say they can’t buy', meaning: 'Check **Needs you** on Overview. You need at least one product in stock and your bank details under **Settings → Bank transfer**.' },
              { term: 'I can’t find a page on my phone', meaning: 'The bottom bar shows the main pages. Transfers, Earnings, Finance, Team and Build with AI are in the menu on a computer, or linked from Overview and Settings.' },
              { term: 'Can I change my web address?', meaning: 'Not your shelflyd.shop address. You can add your own domain instead.' },
              { term: 'A customer sent a receipt but no money arrived', meaning: 'Click **Not received** with a short reason. Never confirm from the receipt alone.' },
              { term: 'How do I refund a transfer?', meaning: 'Cancel the order, then transfer the money back from your bank.' },
              { term: 'Does my team get order emails?', meaning: 'No, only the owner. Team members see orders in the dashboard.' },
              { term: 'I need help', meaning: 'Reply to any email from Shelflyd, or use the support email shown in it.' },
            ] },
          ],
        },
      ],
    },
  ],
};
