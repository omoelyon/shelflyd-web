import type { GuideBook } from './types';

/**
 * The Shelflyd team's guide to the admin (admin.shelflyd.com). Only shown inside the admin, behind the admin sign-in.
 * Written from the admin pages (src/app/admin/**) and the backend services they call; keep it in step when they change.
 * Never put secrets, passwords or bank account numbers in here.
 */
export const ADMIN_GUIDE: GuideBook = {
  key: 'admin',
  title: 'Team guide',
  summary: 'How to run Shelflyd from the admin: what to check each day, how to confirm payments, and what every switch does.',
  groups: ['Every day', 'Money', 'Sellers and events', 'Platform settings', 'Reference'],
  articles: [
    {
      slug: 'daily-checklist',
      group: 'Every day',
      title: 'Daily checklist',
      summary: 'What to look at each day, and where.',
      sections: [
        {
          heading: 'Start on Overview',
          blocks: [
            { p: '**Overview** has a **Needs you** list. Each row links to the page where you deal with it. When it says “You’re all caught up”, there’s nothing waiting.' },
            { terms: [
              { term: 'Seller payments to confirm', meaning: 'Sellers who paid Shelflyd by transfer and uploaded a receipt. Check the company account first. See **Confirm payments to Shelflyd**.' },
              { term: 'ID checks to review', meaning: 'BVN or NIN checks where the name didn’t match or the ID is on another account. See **ID checks**.' },
              { term: 'Stores waiting for approval', meaning: 'Usually zero: new stores open straight away. A store is only waiting if someone set it to Pending.' },
            ] },
            { p: 'The pill at the top shows how shoppers can pay right now. If it says “No way to pay is switched on”, no store can take orders: fix it on **Features** straight away.' },
          ],
        },
        {
          heading: 'Then',
          blocks: [
            { list: [
              '**Businesses**: look for new stores stuck on setup (amber chips) and reach out if they need help.',
              '**Events**: check new events have been set up by their organisers.',
              '**AI shop builds**: look for builds marked **Stopped, needs retry** and let the seller know they can retry for free.',
              'The support inbox: the only email the admin sends the team is “Check the account” for seller transfers, and it goes to the support address.',
            ] },
            { warn: 'Nothing emails the team about new ID checks, new stores or failed refunds. Check **Overview** at least once a day.' },
          ],
        },
      ],
    },
    {
      slug: 'confirm-platform-payments',
      group: 'Money',
      title: 'Confirm payments to Shelflyd',
      summary: 'Sellers paying Shelflyd by bank transfer for Build with AI, domains and AI credit.',
      sections: [
        {
          heading: 'What these are',
          blocks: [
            { p: '**Platform payments** are sellers paying Shelflyd itself, not shoppers paying stores. They cover:' },
            { terms: [
              { term: 'AI website build', meaning: 'Build with AI, Starter or Pro. Reference starts with **SHB**.' },
              { term: 'AI credit', meaning: 'Top-ups for the AI assistants. Reference starts with **AIC**.' },
              { term: 'Domain', meaning: 'Buying a domain from the dashboard. Uses the domain order’s reference.' },
            ] },
            { p: 'Sellers pay by transfer when **Sellers pay Shelflyd by transfer** is on, or when online payments are off for their store. They see Shelflyd’s company account details, transfer with the reference as the narration, and upload a receipt. The support inbox then gets an email: “Check the account: ₦… from [store]”.' },
          ],
        },
        {
          heading: 'Confirming a payment',
          blocks: [
            { steps: [
              'Open **Platform payments** and choose **To confirm**.',
              'Open the receipt on the card.',
              'Check the company bank account for the exact amount, with the reference in the narration.',
              'If it’s there, click **Money received**. If it isn’t, click **Not received** and give a reason.',
            ] },
            { warn: '**Money received** can’t be undone, and there’s no second “are you sure?”. It immediately starts the AI build, adds the AI credit, or registers the domain (which Shelflyd pays the registrar for). Only click it once you can see the money in the account.' },
          ],
        },
        {
          heading: 'What happens next',
          blocks: [
            { terms: [
              { term: 'Money received', meaning: 'The seller is emailed “Payment received”. The build starts, the credit is added or the domain is registered.' },
              { term: 'Not received', meaning: 'The purchase is cancelled and the seller is emailed your reason (up to 250 characters), with their reference, and asked to reply with their bank’s receipt. If you leave the reason empty they’re told “We couldn’t find this transfer in our account.”' },
            ] },
            { p: '**No receipt yet** lists sellers who started a transfer but haven’t uploaded a receipt. You can’t act on those; they never expire. **Done** shows past decisions.' },
          ],
        },
      ],
    },
    {
      slug: 'store-payments',
      group: 'Money',
      title: 'Shopper payments to stores',
      summary: 'How shoppers pay sellers, and what the team does (mostly nothing).',
      sections: [
        {
          heading: 'Online payments',
          blocks: [
            { p: 'When **Online payments** is on, shoppers pay by card, bank or USSD through Paystack. The money is split: the seller’s share goes to their payout account and Shelflyd keeps its fee. Payments settle on their own. Every 10 minutes Shelflyd re-checks payments still pending with Paystack and completes any that went through.' },
            { p: 'The **Payments** page lists every shopper payment across all stores. It’s for looking things up only: there are no buttons.' },
          ],
        },
        {
          heading: 'Bank transfers to the seller',
          blocks: [
            { p: 'With **Pay seller by transfer** on, shoppers transfer straight to the seller’s bank and upload a receipt. **The seller** confirms it in their dashboard, under **Transfers**. The team doesn’t confirm these.' },
            { tip: 'If a shopper says a seller isn’t confirming their transfer, contact the seller. The order stays waiting until the seller confirms or rejects it.' },
          ],
        },
        {
          heading: 'Cancelling and refunds',
          blocks: [
            { p: 'There are no cancel or refund buttons in the admin yet. Ask the developer if an order needs cancelling or a failed refund needs retrying.' },
          ],
        },
        {
          heading: 'Refund repayments',
          blocks: [
            { p: 'Paystack takes a card refund from Shelflyd’s balance, even when the store’s share was already paid out. So the store owes back the full amount refunded, Paystack’s fee included (Paystack keeps its fee on a refund). Shelflyd charges no fee of its own on orders and bears none of the refund.' },
            { list: [
              'It’s taken automatically from the store’s share of its next card sales.',
              'Anything still owed after 14 days is asked for by transfer (it appears on **Platform payments** as “Refund repayment”), and the store takes no new orders until you confirm it.',
              'Each store’s **Payments** tab shows what it owes and how it was repaid. **Write off** clears what’s left if Shelflyd decides to bear it.',
            ] },
          ],
        },
      ],
    },
    {
      slug: 'ai-usage-and-credit',
      group: 'Money',
      title: 'AI usage and credit',
      summary: 'What stores spend on the AI assistants, and how to adjust a store’s credit.',
      sections: [
        {
          heading: 'How AI is paid for',
          blocks: [
            { p: 'Stores use prepaid AI credit for the shopper and seller assistants. Every store starts with a small free credit. Each answer is deducted from the balance, and the assistants stop when it runs out. Stores top up by card or by transfer (transfers appear in **Platform payments**).' },
            { p: 'Build with AI is paid for separately by its own price, so the AI it uses isn’t taken from the store’s credit.' },
          ],
        },
        {
          heading: 'The AI assistants page',
          blocks: [
            { list: [
              '**Test connection** sends one tiny request to the AI provider to check it’s working. No store is charged.',
              'Pick **Last 7 / 30 / 90 days** to see what stores were charged, what the provider cost, the margin and how much credit was bought.',
              '**Models** and **Top businesses** show where the usage comes from.',
            ] },
          ],
        },
        {
          heading: 'Adjusting a store’s credit',
          blocks: [
            { steps: [
              'Find the store’s number (the #id shown under **Top businesses**, or ask the developer).',
              'Under **Adjust a business’s AI credit**, enter the **Business ID**, the amount in naira (negative to take credit away) and a reason.',
              'Click **Apply**.',
            ] },
            { warn: 'The store sees your reason in its credit history, so write it for them. There’s no confirmation step and no name check: a wrong Business ID credits the wrong store. Double-check the number before you click **Apply**.' },
          ],
        },
      ],
    },
    {
      slug: 'shop-builds',
      group: 'Money',
      title: 'Build with AI',
      summary: 'Prices, statuses, and what to do when a build stops.',
      sections: [
        {
          heading: 'Prices',
          blocks: [
            { p: 'The **Prices** card on **AI shop builds** sets what sellers pay: Starter (25 products, 1 round of changes) and Pro (80 products, 3 rounds of changes). Use whole naira between ₦1,000 and ₦5,000,000. Pro can’t cost less than Starter.' },
            { p: 'New prices apply to new builds only. A seller already waiting to pay keeps the price they were shown. Every change is recorded under **Recent changes** on **Features**.' },
          ],
        },
        {
          heading: 'Build statuses',
          blocks: [
            { terms: [
              { term: 'Not paid', meaning: 'The seller started but hasn’t paid.' },
              { term: 'Payment failed', meaning: 'The payment failed, or the team marked the transfer **Not received**.' },
              { term: 'Paid, queued', meaning: 'Paid and about to start.' },
              { term: 'Building', meaning: 'The AI is making the website.' },
              { term: 'Ready for review', meaning: 'The seller is looking at their new website. The team doesn’t review builds.' },
              { term: 'Stopped, needs retry', meaning: 'Something went wrong. The seller can retry for free from their dashboard. Builds stuck for 30 minutes are stopped automatically.' },
              { term: 'Published', meaning: 'The seller put the website live.' },
            ] },
          ],
        },
      ],
    },
    {
      slug: 'businesses',
      group: 'Sellers and events',
      title: 'Businesses',
      summary: 'Everything about a store in one place, which stores are set up, and approving or suspending a store.',
      sections: [
        {
          heading: 'A store’s page',
          blocks: [
            { p: 'Click any store on **Businesses** to open its page. Everything about that store lives there:' },
            { terms: [
              { term: 'Overview', meaning: 'Setup progress (what’s stopping it selling), numbers, the owner’s contact details, how customers pay it, its storefront, domain and pickup address.' },
              { term: 'Products', meaning: 'Every product, hidden ones included. Click one for its photos, prices and description.' },
              { term: 'Orders', meaning: 'All its orders, filterable. Click one for the customer, delivery or pickup, and items.' },
              { term: 'Payments', meaning: 'Transfers waiting for the seller to confirm, every shopper payment, and what it has paid Shelflyd.' },
              { term: 'Team, Events', meaning: 'Who helps run the store, and the event markets it applied to.' },
            ] },
            { p: '**Open storefront** shows the shop as customers see it, and **Add products** adds products for the owner.' },
          ],
        },
        {
          heading: 'Reading the list',
          blocks: [
            { p: 'Each store shows a **Setup** bar and chips for what’s missing. Amber chips are required before the store can sell; grey ones are optional.' },
            { terms: [
              { term: 'No products', meaning: 'Required. The store has nothing to sell.' },
              { term: 'Customers can’t pay yet', meaning: 'Required. No payout account (or no bank details, when payment is by transfer).' },
              { term: 'Owner not verified', meaning: 'Required only while **Require seller verification** is on.' },
              { term: 'No ID check', meaning: 'Required only while **Require an ID check** is on.' },
              { term: 'No pickup address / No logo', meaning: 'Optional.' },
            ] },
            { tip: 'Stores that haven’t finished setup get up to two reminder emails automatically (a day after signing up, then two days later). See **Automatic jobs and emails**.' },
          ],
        },
        {
          heading: 'Approve, suspend, set pending',
          blocks: [
            { terms: [
              { term: 'Approve', meaning: 'Makes the store active. The owner is emailed (and texted if they have a phone number) that it’s live, or that it’s active again.' },
              { term: 'Suspend', meaning: 'Hides the storefront and stops new orders. Paid orders aren’t cancelled. The owner is emailed straight away.' },
              { term: 'Set Pending', meaning: 'Only for suspended stores. No email.' },
            ] },
            { warn: '**Suspend** acts on the first click, with no confirmation, and emails the seller immediately. Be sure you’re on the right row.' },
          ],
        },
      ],
    },
    {
      slug: 'add-products-for-a-store',
      group: 'Sellers and events',
      title: 'Add products for a store',
      summary: 'Adding one product, or a whole spreadsheet, to a seller’s store for them.',
      sections: [
        {
          heading: 'How to',
          blocks: [
            { steps: [
              'On **Businesses**, click **Add products** next to the store, or open the store and click **Add products** at the top.',
              'Choose **Upload a spreadsheet** for many products, or **Add one product**.',
              'For a spreadsheet: upload the seller’s price list (Excel or CSV, using the template’s column names), fix anything marked in red, then click **Add products**. Photos can be links in a **Photos** column (shown straight from the site they’re on) or added per row.',
            ] },
            { p: 'The products belong to the store as if the owner had added them, and go live straight away. Names must be new in that store; categories are matched by name or created.' },
            { warn: 'Check the store name at the top before adding. There’s no undo for a whole upload: the seller would have to delete the products one by one.' },
          ],
        },
      ],
    },
    {
      slug: 'id-checks',
      group: 'Sellers and events',
      title: 'ID checks',
      summary: 'Reviewing BVN or NIN checks that need a person.',
      sections: [
        {
          heading: 'How checks work',
          blocks: [
            { p: 'Sellers take a selfie and enter their BVN or NIN. Shelflyd checks the selfie is a live person, matches it to the ID photo, and compares the name on the ID with the name on the account. Each check costs Shelflyd money, so sellers get 3 tries a day.' },
            { list: [
              'A clear match verifies the seller automatically.',
              'A clear failure (no face, wrong face, ID not found) fails automatically and the seller can try again.',
              'Anything in between comes to you under **To review**: usually a name that doesn’t quite match, or an ID already used on another account.',
            ] },
          ],
        },
        {
          heading: 'Reviewing',
          blocks: [
            { p: 'Each card shows the name on the account next to the name on the BVN/NIN, the last four digits, and the name, face and live scores. A **Test data** tag means it was a sandbox check.' },
            { terms: [
              { term: 'Same person', meaning: 'Verifies the seller. Use it for nicknames, middle names, spelling or name order differences you’re satisfied with.' },
              { term: 'Reject', meaning: 'The seller sees your reason on their Verify page and can try again.' },
            ] },
            { warn: '**Same person** can’t be undone and has no confirmation. Sellers aren’t emailed either way: they only see the result on their Verify page.' },
          ],
        },
      ],
    },
    {
      slug: 'events',
      group: 'Sellers and events',
      title: 'Events',
      summary: 'Creating event markets, inviting organisers, and pausing an event.',
      sections: [
        {
          heading: 'Creating an event',
          blocks: [
            { steps: [
              'On **Events**, click **New event**.',
              'Enter the **Event name**, its **Address** (shelflyd.com/events/…) and the **Organiser’s email**.',
              'Click **Create and invite**. The event is created unpublished and the organiser is emailed an invite (valid 7 days).',
            ] },
            { warn: 'The address can’t be changed later, by anyone. Check the spelling before creating.' },
            { p: 'The organiser then adds the days and venue, publishes the event and approves businesses. Point them to the organiser guide at shelflyd.com/guide/organisers.' },
          ],
        },
        {
          heading: 'Managing an event',
          blocks: [
            { list: [
              '**Invite** another organiser by email, or **Cancel** a pending invite.',
              '**Remove** an organiser. Only the team can do this; organisers can’t remove each other.',
              '**Open as organiser** gives you the organiser’s full event dashboard, for help or edits.',
              '**View market** opens the public page (live events only).',
            ] },
          ],
        },
        {
          heading: 'Pausing',
          blocks: [
            { p: '**Pause** takes a live event down: its market and apply link stop working until you **Unpause** it. Organisers see “Paused by Shelflyd”. There’s no delete.' },
            { warn: 'Only pause events that are live. **Unpause** puts an event live if it has days and a venue, even one its organiser never published.' },
          ],
        },
      ],
    },
    {
      slug: 'features',
      group: 'Platform settings',
      title: 'Features and the site notice',
      summary: 'Switching features on or off, exceptions for single stores, and the notice strip.',
      sections: [
        {
          heading: 'How switches work',
          blocks: [
            { p: 'Each switch turns a feature on or off for everyone, within about 30 seconds. **Needs setup** means the server is missing something (usually a key) and the switch can’t be turned on until the developer adds it.' },
            { p: 'Risky switches ask you to confirm and explain what will happen. Every change is recorded under **Recent changes** with who made it.' },
          ],
        },
        {
          heading: 'Exceptions for one store',
          blocks: [
            { p: 'Some features can be set per store. Under **Store exceptions**, search for the store, choose **On for this store** or **Off for this store**, add why, and click **Add exception**. An exception wins over the main switch for that store. Remove it with the bin icon to go back to the platform setting.' },
          ],
        },
        {
          heading: 'Switches to be careful with',
          blocks: [
            { terms: [
              { term: 'Online payments / Paystack', meaning: 'Off means no card payments. If **Pay seller by transfer** is also off, no store can take orders.' },
              { term: 'Require a payout account', meaning: 'Off means shopper money for stores without a payout account lands in Shelflyd’s own Paystack account, to be paid out by hand.' },
              { term: 'Flutterwave / Stripe', meaning: 'Money goes to Shelflyd, not split to the seller. Off by default.' },
              { term: 'Subscription billing', meaning: 'On starts charging sellers for their plan, including saved cards.' },
              { term: 'New seller sign-ups', meaning: 'Off stops anyone opening a new store.' },
              { term: 'Require seller verification / Require an ID check', meaning: 'On stops stores taking orders until the owner completes the step.' },
              { term: 'Setup reminder emails', meaning: 'Switches immediately, with no confirmation.' },
            ] },
          ],
        },
        {
          heading: 'The site notice',
          blocks: [
            { p: 'The **Site notice** shows a strip across the top of shelflyd.com and every seller dashboard. Write a message (up to 240 characters), pick a colour (blue for information, amber for a warning, green for good news), click **Save**, then turn on **Show the site notice**.' },
            { tip: 'Use it for planned downtime, payment problems or holiday delivery delays. Turn it off when it no longer applies.' },
          ],
        },
      ],
    },
    {
      slug: 'categories-users-products',
      group: 'Platform settings',
      title: 'Categories, users, products and orders',
      summary: 'The lookup pages, and the one that can delete things.',
      sections: [
        {
          heading: 'Categories',
          blocks: [
            { p: 'Categories are what shoppers browse by. Click **New Category** to add one (name, description and an emoji icon), or the pencil to edit.' },
            { warn: 'The bin icon deletes a category at once, with no confirmation and no undo. Products in it are left without a category. Rename or merge instead of deleting where you can.' },
          ],
        },
        {
          heading: 'Lookup pages',
          blocks: [
            { terms: [
              { term: 'Users', meaning: 'Search by name, email or phone. **Staff** marks admins. No actions.' },
              { term: 'A store’s products and orders', meaning: 'Open the store from **Businesses**: its **Products** and **Orders** tabs show everything, with details for each.' },
            ] },
          ],
        },
      ],
    },
    {
      slug: 'access',
      group: 'Platform settings',
      title: 'Signing in and admin access',
      summary: 'How the admin sign-in works, and who can be an admin.',
      sections: [
        {
          heading: 'Signing in',
          blocks: [
            { p: 'Sign in at **admin.shelflyd.com** with an admin account. The admin sign-in only works on that address and lasts 7 days. Being signed in to the admin doesn’t sign you in to shelflyd.com or the seller dashboard, and the other way round.' },
            { tip: 'Use a separate, ordinary account to look at your own store or shop as a buyer. Don’t use the admin account for that.' },
          ],
        },
        {
          heading: 'Adding an admin',
          blocks: [
            { p: 'There’s no button to make someone an admin. Ask the developer. Share each person’s own account; never share the main admin password.' },
          ],
        },
      ],
    },
    {
      slug: 'automatic-jobs-and-emails',
      group: 'Reference',
      title: 'Automatic jobs and emails',
      summary: 'What Shelflyd does on its own, and which emails go out when.',
      sections: [
        {
          heading: 'Jobs that run by themselves',
          blocks: [
            { terms: [
              { term: 'Setup reminders', meaning: 'Every day at 10am Lagos time. Stores that can’t sell yet get a first email a day after signing up and a second two days later, never more than two. Each lists what’s missing, with a button to fix it. Needs **Setup reminder emails** on and email set up.' },
              { term: 'Payment check', meaning: 'Every 10 minutes, re-checks shopper payments still pending with Paystack.' },
              { term: 'Morning brief', meaning: 'From 7am Lagos time, a daily summary email to store owners who asked for it.' },
              { term: 'Stuck builds', meaning: 'Every 5 minutes, AI builds running over 30 minutes are stopped so the seller can retry free.' },
              { term: 'Domains', meaning: 'Every few minutes, moves domain setups and purchases along, so a paid domain always ends in a working domain or a refund.' },
              { term: 'Subscriptions', meaning: 'Hourly, only when **Subscription billing** is on: charges plans and sends trial and lapse reminders.' },
            ] },
          ],
        },
        {
          heading: 'Emails the team gets',
          blocks: [
            { p: 'Only one: “Check the account: ₦… from [store]” when a seller uploads a transfer receipt for a payment to Shelflyd. It goes to the support email address, which is also the address sellers see in every email.' },
          ],
        },
        {
          heading: 'Emails your actions send',
          blocks: [
            { terms: [
              { term: 'Approve a store', meaning: 'Email to the owner, plus a text if they have a phone number.' },
              { term: 'Suspend a store', meaning: 'Email to the owner.' },
              { term: 'Confirm or reject a payment', meaning: 'Email to the seller.' },
              { term: 'Create an event or invite an organiser', meaning: 'Invite email to the organiser.' },
              { term: 'ID check decision', meaning: 'No email. The seller sees it on their Verify page.' },
              { term: 'Credit adjustment, categories, features', meaning: 'No email. A credit adjustment shows in the store’s credit history.' },
            ] },
          ],
        },
      ],
    },
    {
      slug: 'not-in-the-admin-yet',
      group: 'Reference',
      title: 'Not in the admin yet',
      summary: 'Things you might need that still need the developer.',
      sections: [
        {
          heading: 'Ask the developer for',
          blocks: [
            { list: [
              'Cancelling an order, or retrying a refund that failed.',
              'Making someone an admin, or removing admin access.',
              'Blocking a user account.',
              'Clearing out transfers to Shelflyd that never got a receipt.',
              'Changing an event’s address.',
            ] },
          ],
        },
      ],
    },
  ],
};
