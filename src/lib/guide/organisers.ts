import type { GuideBook } from './types';

/**
 * The guide for event organisers: people Shelflyd invites to run an event market (a fair, pop-up or bazaar where
 * businesses sell, online and at their stands). Written from the event code (backend api/events/EventService.java,
 * frontend src/app/organiser/**); keep it in step when those change.
 */
export const ORGANISER_GUIDE: GuideBook = {
  key: 'organisers',
  title: 'Running an event market',
  summary: 'For organisers of fairs, pop-ups and bazaars: set up your event, choose who sells, share the market and follow sales.',
  groups: ['Start here', 'Before the event', 'On the day and after'],
  articles: [
    {
      slug: 'getting-started',
      group: 'Start here',
      title: 'Getting started as an organiser',
      summary: 'How you get access to your event, and a tour of your event dashboard.',
      sections: [
        {
          heading: 'What an event market is',
          blocks: [
            { p: 'An event market is your event’s own page on Shelflyd. The businesses you approve show their products there, so attendees can browse and buy before, during and after the event. Shoppers can choose to collect their order at the business’s stand on an event day.' },
            { p: 'Shelflyd charges organisers nothing to use it. There are no stall fees, tickets or commissions in Shelflyd. If you charge businesses for a stand, arrange that with them directly.' },
          ],
        },
        {
          heading: 'Getting access',
          blocks: [
            { p: 'Organisers join by invitation only. Shelflyd creates your event and sends you an email titled “You’re invited to organise [your event] on Shelflyd”. You don’t need a store to be an organiser.' },
            { steps: [
              'Open the email and click **Open [your event]**.',
              'If you already have a Shelflyd account, click **Sign in to accept**. If not, click **Create my account** and sign up with the same email the invite was sent to.',
              'Click **Accept and open [your event]**. Your event dashboard opens.',
            ] },
            { warn: 'The invite works for 7 days, and only for the email address it was sent to. If you are signed in with a different account, sign out and open the link again. If it has expired, ask Shelflyd (or a co-organiser) to send a new one.' },
          ],
        },
        {
          heading: 'Signing in later',
          blocks: [
            { p: 'Your tools are at **app.shelflyd.com/organiser**. Sign in with your usual Shelflyd email and password. If you organise one event, it opens straight away. If you organise several, you’ll see **Your events** and can pick one.' },
            { link: { label: 'Open your events', href: '/organiser' } },
          ],
        },
        {
          heading: 'Your event dashboard',
          blocks: [
            { terms: [
              { term: 'Overview', meaning: 'Numbers at a glance, your links to share, and the **Get your event ready** checklist.' },
              { term: 'Businesses', meaning: 'Applications to review and the businesses you’ve approved. An amber number shows how many are waiting.' },
              { term: 'Sales', meaning: 'Orders and sales made through your event market, by business and by day.' },
              { term: 'Event details', meaning: 'Name, venue, description, banner, event days and applications.' },
              { term: 'Organisers', meaning: 'Who else runs the event with you, and invites you’ve sent.' },
            ] },
            { p: 'At the top you’ll see your event’s status: **Not published** while you set it up, **Live** once published, or **Paused by Shelflyd**.' },
          ],
        },
      ],
    },
    {
      slug: 'set-up-your-event',
      group: 'Before the event',
      title: 'Set up and publish your event',
      summary: 'Add the days, venue and banner, open applications, then publish.',
      sections: [
        {
          heading: 'Fill in the event details',
          blocks: [
            { p: 'Go to **Event details**. Everything is on one form. Click **Save changes** when you’re done.' },
            { list: [
              '**Name**: how the event appears everywhere (up to 120 characters).',
              '**Venue**: where it happens, written the way attendees would search for it, e.g. “Eko Convention Centre, Victoria Island, Lagos”.',
              '**Description** (optional): what the event is, who it’s for, anything attendees should know.',
              '**Banner** (optional): a wide picture, about 1500 × 500 pixels, in JPEG, PNG or WebP.',
            ] },
          ],
        },
        {
          heading: 'Add the event days',
          blocks: [
            { p: 'Under **Event days**, click **Add a day** for each day the event runs, with its opening and closing times (Lagos time). The days don’t have to be in a row.' },
            { list: [
              'You can add up to 14 days.',
              'Each date can be added once.',
              'A day must close after it opens on the same date. Events that run past midnight aren’t supported yet.',
            ] },
            { tip: 'If you change the days after publishing, every approved business is emailed the new dates when you save.' },
          ],
        },
        {
          heading: 'Open applications',
          blocks: [
            { p: 'Under **Applications**, turn on **Accept applications** so businesses can apply through your link. You can also set **Close applications on** to stop new applications at a date and time. Leave it empty to take applications until the event ends.' },
          ],
        },
        {
          heading: 'Publish',
          blocks: [
            { p: 'On **Overview**, click **Publish the event**. You need at least one day and a venue first. Once it’s live, your links start working and the market can be found on Shelflyd.' },
            { warn: 'You can’t unpublish an event yourself, and the event’s address (shelflyd.com/events/…) can’t be changed. If you need an event taken down, contact Shelflyd.' },
          ],
        },
      ],
    },
    {
      slug: 'share-your-links',
      group: 'Before the event',
      title: 'Share your links',
      summary: 'One link for businesses to apply, one for attendees to shop, each with a QR code.',
      sections: [
        {
          heading: 'Your two links',
          blocks: [
            { p: 'On **Overview**, under **Links to share**, you’ll find:' },
            { terms: [
              { term: 'For businesses', meaning: '**Apply to sell**: shelflyd.com/events/your-event/join. Send this to vendors. Businesses already on Shelflyd apply with their store, and new ones can create a store and apply straight after.' },
              { term: 'For attendees', meaning: '**The event market**: shelflyd.com/events/your-event. Put this on your flyers, posts and tickets so people can browse what’s on sale.' },
            ] },
            { p: 'Click **Copy** to copy a link, or **Download QR code** to get a picture you can print on banners, flyers or stand signs.' },
            { tip: 'The links only work once the event is published. Before that, people see that the event isn’t open.' },
          ],
        },
        {
          heading: 'What attendees see',
          blocks: [
            { list: [
              'Your banner, dates, venue and description.',
              '**Who’s selling**: every approved business that’s ready to sell. Tap one to see only its products.',
              '**Everything at the event**: all products, with search and categories.',
              'After the event ends, the page stays up so people can still buy from the businesses.',
            ] },
          ],
        },
      ],
    },
    {
      slug: 'review-applications',
      group: 'Before the event',
      title: 'Review applications',
      summary: 'Approve or decline businesses, add ones you’ve invited yourself, and see who is ready.',
      sections: [
        {
          heading: 'Reviewing an application',
          blocks: [
            { p: 'Go to **Businesses** and choose **To review**. Each card shows the store, how long it’s been on Shelflyd, the owner’s contact details, how many products it has and how far its setup is, and any note the business left you.' },
            { steps: [
              'Click the store name to look at its shop if you want to check what it sells.',
              'Click **Approve** to accept it. The business gets an email saying it’s in.',
              'Or click **Don’t approve**. You can add a short note (up to 250 characters). It’s emailed to the business.',
            ] },
            { p: 'You don’t get an email when a business applies. Check the **Businesses** tab: the amber number shows how many are waiting.' },
          ],
        },
        {
          heading: 'Approved isn’t always in the market yet',
          blocks: [
            { p: 'An approved business appears in your market only once it’s ready to sell: its store is open, it has at least one product at the event, and it can take payment. Until then its card says “not in the market until ready to sell”. Badges such as **No products yet** or **Store setup not finished** show what’s missing.' },
            { tip: 'If a business is approved but not showing, ask them to finish their setup in their Shelflyd dashboard. The **Overview** numbers show how many approved businesses are **In the market**.' },
          ],
        },
        {
          heading: 'Adding a business yourself',
          blocks: [
            { p: 'For a business that already sells on Shelflyd, click **Add a business**, search for its name and add it. It’s approved straight away and emailed. New businesses should use your apply link instead.' },
          ],
        },
        {
          heading: 'Changing your mind',
          blocks: [
            { terms: [
              { term: 'Remove from event', meaning: 'Takes an approved business out of your market. You can add a note, and it’s emailed to them. A removed business can’t apply again on its own.' },
              { term: 'Approve after all', meaning: 'Brings back a business you declined or removed.' },
              { term: 'Withdrew', meaning: 'The business pulled out itself. It can apply again while applications are open.' },
            ] },
          ],
        },
      ],
    },
    {
      slug: 'co-organisers',
      group: 'Before the event',
      title: 'Add co-organisers',
      summary: 'Give your team the same access to the event.',
      sections: [
        {
          heading: 'Inviting someone',
          blocks: [
            { steps: [
              'Go to **Organisers**.',
              'Under **Invite a co-organiser**, enter their email and click **Send invite**.',
              'They get the same invite email you did, valid for 7 days.',
            ] },
            { p: 'Co-organisers get the same access as you, for this event only. Pending invites show **Invited, not accepted yet** or **Invite expired**, and you can **Cancel** them. Sending a new invite to the same email replaces the old one.' },
            { warn: 'Organisers can’t remove each other. To take someone off the event, contact Shelflyd.' },
          ],
        },
      ],
    },
    {
      slug: 'sales-and-collection',
      group: 'On the day and after',
      title: 'Sales and collecting at the event',
      summary: 'How shoppers buy through your market, collect at a stand, and how you follow sales.',
      sections: [
        {
          heading: 'How shoppers buy',
          blocks: [
            { p: 'Shoppers add products from your market to their cart and check out the same way as any Shelflyd order. They pay the business directly; nothing goes through the organiser.' },
            { p: 'While the event still has days left, checkout offers **At the event** first: the shopper picks an event day and collects from the business’s stand. They show a pickup code at the stand to collect.' },
            { tip: 'Tell attendees they can order ahead and collect at the stand. It cuts queues and helps businesses bring the right stock.' },
          ],
        },
        {
          heading: 'Following sales',
          blocks: [
            { p: 'The **Sales** tab shows:' },
            { list: [
              '**Orders**, **Sales**, **Collect at the event** and **Collected** totals.',
              '**By business**: how each business is doing, including approved businesses with no sales yet.',
              '**By day**: orders placed, orders to collect and sales for each day.',
            ] },
            { p: 'Amounts are what the items came to, before delivery and fees. Cancelled orders aren’t counted. The page updates every minute.' },
          ],
        },
        {
          heading: 'What counts as an event sale',
          blocks: [
            { p: 'An order counts when the shopper added products from your market page, from a business you approved. Orders a business gets through its own shop, outside your market, aren’t included.' },
          ],
        },
      ],
    },
    {
      slug: 'common-questions',
      group: 'On the day and after',
      title: 'Common questions',
      summary: 'Quick answers about publishing, fees, emails and pausing.',
      sections: [
        {
          heading: 'Questions',
          blocks: [
            { terms: [
              { term: 'Can I unpublish?', meaning: 'Not yourself. Contact Shelflyd, who can pause the event. While paused, its market page and apply link stop working.' },
              { term: 'Can I change the address?', meaning: 'No. The shelflyd.com/events/… address is set when Shelflyd creates the event.' },
              { term: 'Does Shelflyd take a cut?', meaning: 'Not from organisers, and Shelflyd doesn’t pay organisers a share of sales either.' },
              { term: 'Will I be emailed about applications?', meaning: 'No. Check the **Businesses** tab for the number waiting.' },
              { term: 'A business can’t apply', meaning: 'Check that the event is published, **Accept applications** is on, and the closing date hasn’t passed. Only a store’s owner can apply, not team members.' },
              { term: 'A business isn’t showing', meaning: 'It must be approved and ready to sell. See its badges on the **Businesses** tab.' },
              { term: 'Can I download sales?', meaning: 'Not yet. The **Sales** tab shows everything on screen.' },
            ] },
          ],
        },
      ],
    },
  ],
};
