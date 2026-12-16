/**
 * Shelflyd's policies, as shown at /legal/<slug>. Plain-language drafts written from how the platform actually works
 * (sellers ship and handle returns, card payments split to the seller through Paystack, bank transfers go straight to
 * the seller, no wallets). Company details are Elward Technology Ltd's (CAC RC 10040845). Have a Nigerian lawyer
 * review the text; change UPDATED whenever the terms change.
 */

export type LegalBlock = { p: string } | { list: string[] };

export interface LegalSection {
  heading: string;
  blocks: LegalBlock[];
}

export interface LegalDocument {
  slug: string;
  title: string;
  /** One line under the title. */
  summary: string;
  updated: string;
  sections: LegalSection[];
}

const COMPANY = 'Elward Technology Ltd';
const SUPPORT = 'adeolae53@gmail.com';
const UPDATED = '16 December 2026';

export const LEGAL_DOCUMENTS: LegalDocument[] = [
  {
    slug: 'terms',
    title: 'Terms of Service',
    summary: 'The agreement between you and Shelflyd when you shop or sell on the platform.',
    updated: UPDATED,
    sections: [
      {
        heading: 'Who we are',
        blocks: [
          { p: `Shelflyd is operated by ${COMPANY}, a company registered in Nigeria (RC 10040845) at 49, Funsho Kinoshi Street, Ago-Palaceway, Okota, Lagos State, Nigeria ("Shelflyd", "we", "us"). Shelflyd is an online marketplace: independent businesses ("sellers") open stores on Shelflyd and sell directly to shoppers.` },
          { p: 'When you buy on Shelflyd, your contract for the goods is with the seller, not with Shelflyd. We provide the platform, process online payments through our payment partner, and help when something goes wrong.' },
        ],
      },
      {
        heading: 'Your account',
        blocks: [
          { list: [
            'You must be at least 18, or use Shelflyd with a parent or guardian’s permission.',
            'Give accurate details and keep your password private. You are responsible for what happens under your account.',
            'Tell us at once at ' + SUPPORT + ' if you think someone else has used your account.',
            'We may suspend or close accounts that break these terms or our Acceptable Use Policy, or to protect shoppers, sellers or the platform.',
          ] },
        ],
      },
      {
        heading: 'Buying on Shelflyd',
        blocks: [
          { p: 'Prices are set by sellers and shown in Naira. Checkout shows the full amount before you pay, including any delivery fee and, for card payments where the seller has chosen to pass it on, the payment processor’s fee.' },
          { p: 'You can pay online through Paystack, or, where a store offers it, by bank transfer directly to the seller’s account followed by uploading your receipt. A bank-transfer order only goes ahead once the seller confirms the money has arrived.' },
          { p: 'Your order is confirmed when payment is confirmed. Delivery, pickup and returns are covered in our Shipping Policy and Returns & Refunds Policy, which form part of these terms.' },
        ],
      },
      {
        heading: 'Selling on Shelflyd',
        blocks: [
          { list: [
            'Sellers must provide true information about themselves and their business, and keep their payout and bank-transfer details accurate.',
            'Sellers are responsible for their listings (descriptions, photos, prices, stock), for the quality and legality of what they sell, for fulfilling orders, and for handling returns and refunds as set out in our policies.',
            'Sellers must follow our Acceptable Use Policy and all applicable Nigerian laws, including consumer protection, tax and food safety rules where relevant.',
            'Online payments are split through Paystack: the seller’s share is settled by Paystack to the seller’s own bank account, and Shelflyd receives only what covers the payment processor’s fee (plus any refund repayment the seller owes, see below). Shelflyd charges no fee on orders. Bank transfers go straight to the seller. Shelflyd does not hold sellers’ money and does not provide wallets or stored balances.',
            'Sellers must only confirm a bank transfer once the money has actually arrived in their account.',
            'Refunds of online payments: when an order paid online is cancelled or refunded, Shelflyd refunds the shopper in full through Paystack. If the seller’s share has already been settled to them, the seller owes Shelflyd the full amount refunded, including the payment processor’s fee (which the processor keeps on a refund). The amount owed is deducted automatically from the seller’s share of their next online payments until it is repaid. Anything still owed 14 days after the refund must be paid to Shelflyd by bank transfer, and the seller’s store will not take new orders until it is paid.',
            'Refunds of bank transfers: the money is in the seller’s own account, so the seller refunds the shopper directly. Sellers who don’t may have their store paused or suspended.',
          ] },
        ],
      },
      {
        heading: 'Fees',
        blocks: [
          { p: 'Shelflyd charges no fee on orders. On card payments, the payment processor (Paystack) charges a fee: each seller chooses whether it’s added at checkout, where it’s shown before you pay, or paid by the seller. There are no fees on bank transfers made directly to sellers.' },
          { p: 'Sellers may pay for optional services such as a Shelflyd plan, AI credit, the AI shop builder or a custom domain. Prices are shown before you pay. Fees already paid are non-refundable except where these terms or the law say otherwise.' },
          { p: 'AI credit can only be used for Shelflyd’s own AI tools (the seller’s business assistant and the shopping assistant on the seller’s store). Only sellers can buy it. It has no cash value and can’t be withdrawn, exchanged for cash or transferred to anyone else.' },
        ],
      },
      {
        heading: 'AI features',
        blocks: [
          { p: 'Shelflyd offers AI assistants that help shoppers order and help sellers run and build their stores. AI answers can be wrong: check prices, totals and product details before you pay, and check AI-built store content before you publish it. Sellers remain responsible for everything published in their store.' },
        ],
      },
      {
        heading: 'Content and intellectual property',
        blocks: [
          { p: 'Sellers keep ownership of the photos, text and brand they upload, and give Shelflyd permission to display and use them to run and promote their store on Shelflyd. You must not upload anything you don’t have the right to use. The Shelflyd name, logo and software belong to us.' },
        ],
      },
      {
        heading: 'Liability',
        blocks: [
          { p: 'Shelflyd is a marketplace and is not the seller of the goods listed. To the extent the law allows, we are not liable for the quality, safety or legality of items sold by sellers, or for losses arising from a seller’s or shopper’s actions. Nothing in these terms limits rights you have under the Federal Competition and Consumer Protection Act or other law that cannot be limited.' },
          { p: 'Where we are liable, our total liability for any claim is limited to the fees you paid Shelflyd in the three months before the claim.' },
        ],
      },
      {
        heading: 'Disputes, changes and governing law',
        blocks: [
          { p: `If you have a problem, contact the seller first, then us at ${SUPPORT}. We aim to help both sides reach a fair outcome. These terms are governed by the laws of the Federal Republic of Nigeria, and the courts of Lagos State have jurisdiction.` },
          { p: 'We may update these terms. We will post the new version here and, for significant changes, tell you by email or in the app before they take effect.' },
        ],
      },
    ],
  },
  {
    slug: 'privacy',
    title: 'Privacy Policy',
    summary: 'What personal data Shelflyd collects, why, who we share it with, and your rights.',
    updated: UPDATED,
    sections: [
      {
        heading: 'Who is responsible',
        blocks: [
          { p: `${COMPANY} is the data controller for personal data processed on Shelflyd. We process personal data in line with the Nigeria Data Protection Act 2023. Contact our data protection lead at ${SUPPORT}.` },
          { p: 'When you buy from a seller, the seller also receives the details needed to fulfil your order and is responsible for how they use them.' },
        ],
      },
      {
        heading: 'What we collect',
        blocks: [
          { list: [
            'Account details: name, email, phone number and password (stored encrypted).',
            'Order details: what you bought, delivery address or pickup station, contact details for delivery, and order history.',
            'Payment details: payment references and status from Paystack. We do not see or store full card numbers. For bank transfers, the receipt you upload.',
            'Seller details: business name and details, payout bank account (verified through Paystack), bank-transfer account, invoicing and tax details you provide.',
            'Seller identity checks: when a seller confirms who they are, their BVN or NIN and a selfie go to our identity provider for checking. We keep only the result, the name on the record, the last four digits and a one-way fingerprint of the number (to spot one ID used on two accounts), never the full number or the photos.',
            'Messages with our AI assistants, so the assistant can keep the conversation and so we can improve it and investigate problems.',
            'Technical data: device and browser information, pages viewed, and product views, used for security and to show sellers how their store is doing (in aggregate).',
          ] },
        ],
      },
      {
        heading: 'Why we use it',
        blocks: [
          { list: [
            'To provide the service: accounts, orders, payments, delivery and pickup (performance of a contract).',
            'To send order emails, receipts and important account messages (contract and legitimate interest).',
            'To prevent fraud and keep the platform secure (legitimate interest and legal obligation).',
            'To meet legal, tax and accounting duties (legal obligation).',
            'To improve Shelflyd (legitimate interest). We do not sell your personal data.',
          ] },
        ],
      },
      {
        heading: 'Who we share it with',
        blocks: [
          { list: [
            'The seller you buy from: your name, contact details, order and delivery or pickup details.',
            'Paystack, to process payments, settle sellers and verify bank accounts.',
            'Dojah, a licensed identity verification provider, to check a seller’s BVN or NIN and selfie against government records, only with the seller’s consent.',
            'Delivery partners (such as Shipbubble and the courier you choose), when you pick courier delivery.',
            'Service providers who host and run Shelflyd for us: cloud hosting and storage, email and SMS delivery, domain registration for sellers’ domains, and AI model providers that power our assistants. They may only use the data to provide their service to us.',
            'Authorities, where the law requires it.',
          ] },
          { p: 'Some providers process data outside Nigeria. Where they do, we rely on the safeguards the Nigeria Data Protection Act requires.' },
        ],
      },
      {
        heading: 'How long we keep it',
        blocks: [
          { p: 'We keep account data while your account is open. Order, payment and tax records are kept for at least six years for legal and accounting reasons. AI conversations are kept for 12 months unless you ask us to delete them earlier.' },
        ],
      },
      {
        heading: 'Your rights',
        blocks: [
          { p: `You can ask to access, correct or delete your personal data, to object to or restrict how we use it, or to receive a copy in a portable format. Email ${SUPPORT}. You can also complain to the Nigeria Data Protection Commission.` },
        ],
      },
      {
        heading: 'Security and cookies',
        blocks: [
          { p: 'We use encryption in transit, encrypted passwords, access controls and monitoring. We use essential cookies to keep you signed in and to make checkout work. We don’t use advertising cookies.' },
        ],
      },
    ],
  },
  {
    slug: 'acceptable-use',
    title: 'Acceptable Use Policy',
    summary: 'What can and can’t be sold or done on Shelflyd.',
    updated: UPDATED,
    sections: [
      {
        heading: 'Items that can’t be sold',
        blocks: [
          { p: 'Sellers may not list or sell:' },
          { list: [
            'Anything illegal in Nigeria, or stolen goods.',
            'Weapons, ammunition, explosives and their parts.',
            'Illegal drugs, controlled substances and drug paraphernalia.',
            'Prescription-only medicines, and medicines or health products not registered with NAFDAC where registration is required.',
            'Counterfeit, replica or unlicensed branded goods, or anything that infringes someone else’s intellectual property.',
            'Adult sexual content or services.',
            'Tobacco, vapes and alcohol sold to anyone under 18, or without any licence the law requires.',
            'Hazardous materials, and food prepared or stored in a way that breaks food safety rules.',
            'Live animals protected by law, and wildlife products.',
            'Financial products, investments, cryptocurrency, gambling, lottery tickets or “get rich” schemes.',
            'Gift cards, vouchers or airtime bought fraudulently, and personal data of any kind.',
            'Services or digital goods the store doesn’t actually provide.',
          ] },
        ],
      },
      {
        heading: 'Things you must not do',
        blocks: [
          { list: [
            'Mislead shoppers about products, prices, stock, condition or delivery times.',
            'Upload fake payment receipts, confirm transfers that weren’t received, or move a sale off Shelflyd to avoid fees or protections.',
            'Use someone else’s identity, account or bank details.',
            'Send spam, harass, threaten or discriminate against anyone.',
            'Attack, overload, scrape or try to break into Shelflyd, or use our AI assistants to produce harmful or unlawful content.',
            'Post content that is hateful, violent, sexually explicit or that you don’t have the rights to.',
          ] },
        ],
      },
      {
        heading: 'What happens if the policy is broken',
        blocks: [
          { p: 'We may remove listings, hold or cancel orders, switch off features, suspend or close stores and accounts, and report activity to the authorities and our payment partners. Report a problem to ' + SUPPORT + '.' },
        ],
      },
    ],
  },
  {
    slug: 'shipping',
    title: 'Shipping & Delivery Policy',
    summary: 'How orders get from the seller to you: pickup, seller delivery and courier delivery.',
    updated: UPDATED,
    sections: [
      {
        heading: 'Who ships',
        blocks: [
          { p: 'Shelflyd is not a warehouse or fulfilment centre. Every order is prepared and sent by the seller you bought from, from their own location. Shelflyd does not hold stock.' },
        ],
      },
      {
        heading: 'Ways to get your order',
        blocks: [
          { list: [
            'Pickup: collect from the seller’s pickup address, or from the pickup station you chose at checkout. Bring your pickup code or pickup pass. We email you when the seller marks the order ready.',
            'Seller delivery: the seller delivers within the delivery areas they list, for the fee shown at checkout. Delivery times are set by the seller.',
            'Courier delivery: where offered, a third-party courier collects from the seller and delivers to you. The courier, fee and estimated time are shown at checkout, and you can track the parcel from your order page.',
          ] },
        ],
      },
      {
        heading: 'Times and fees',
        blocks: [
          { p: 'Delivery fees are shown before you pay. Sellers aim to prepare orders promptly; perishable food is usually prepared for same-day or next-day collection or delivery. Courier times are estimates from the courier and can be affected by traffic, weather and public holidays.' },
        ],
      },
      {
        heading: 'Problems with delivery',
        blocks: [
          { list: [
            'Make sure your address and phone number are correct. Failed deliveries caused by wrong details may need a new delivery fee.',
            'Check your order when you receive it. If something is missing, damaged or wrong, tell the seller and us within 48 hours (or the same day for perishable food), with photos if you can.',
            'If an order hasn’t arrived when expected, contact the seller (their details are on your receipt), or us at ' + SUPPORT + '.',
          ] },
        ],
      },
    ],
  },
  {
    slug: 'returns',
    title: 'Returns & Refunds Policy',
    summary: 'Cancelling orders, returning items, getting your money back, and resolving disputes.',
    updated: UPDATED,
    sections: [
      {
        heading: 'Cancelling an order',
        blocks: [
          { p: 'An order can be cancelled until the seller has dispatched it. Ask the seller (their contact details are on your receipt), or contact us. Sellers may also cancel an order they can’t fulfil, for example if an item has run out.' },
          { list: [
            'Paid online: you are refunded automatically to the card or account you paid with. Banks usually take 3 to 10 working days to show it.',
            'Paid by bank transfer: the money went straight to the seller, so the seller refunds you by transfer. If they don’t within 5 working days, contact us.',
          ] },
        ],
      },
      {
        heading: 'Returns',
        blocks: [
          { p: 'Each seller may set their own return policy, shown in their store. As a minimum on Shelflyd, you can get a replacement or refund if an item:' },
          { list: [
            'is significantly different from its description or photos,',
            'arrives damaged, faulty or incomplete, or',
            'is the wrong item.',
          ] },
          { p: 'Report it to the seller within 48 hours of receiving it (the same day for perishable food), with photos. The seller may ask for the item back unused and in its original packaging. Perishable, personalised, intimate or hygiene items can’t be returned for change of mind.' },
        ],
      },
      {
        heading: 'How refunds are paid',
        blocks: [
          { p: 'Refunds go back the way you paid: online payments to the original card or account through Paystack, bank transfers by transfer from the seller. Delivery fees are refunded when the problem was the seller’s fault. Any card processing fee you paid is refunded when the whole order is refunded.' },
        ],
      },
      {
        heading: 'Disputes',
        blocks: [
          { p: `If you and the seller can’t agree, contact us at ${SUPPORT} with your order number and evidence (photos, messages, receipts). We review both sides, usually within 5 working days, and can cancel and refund an order paid online on your behalf. Repeated problems can lead to a seller being suspended. This doesn’t affect your rights under Nigerian consumer protection law.` },
        ],
      },
    ],
  },
];

export function legalDocument(slug: string): LegalDocument | undefined {
  return LEGAL_DOCUMENTS.find((d) => d.slug === slug);
}
