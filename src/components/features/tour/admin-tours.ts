import type { Tour } from './types';

/** The tour of the admin overview, for new members of the Shelflyd team. */
export const ADMIN_TOURS: Tour[] = [
  {
    id: 'admin-overview',
    matches: (pathname) => pathname === '/admin',
    auto: true,
    steps: [
      {
        title: 'Welcome to the Shelflyd admin',
        body: 'This is where the team runs the platform. Here’s what to check each day and where the important tools are.',
      },
      {
        target: 'admin-needs-you',
        title: 'Needs you',
        body: 'Seller payments to confirm, ID checks to review and stores waiting for approval. Start here every day: nothing else emails you about these.',
      },
      {
        target: 'admin-live',
        title: 'How shoppers can pay',
        body: 'The payment methods switched on right now. If it says no way to pay is on, no store can take orders: fix it on Features straight away.',
      },
      {
        target: 'admin-nav-platform-payments',
        title: 'Platform payments',
        body: 'Sellers paying Shelflyd by transfer for Build with AI, domains and AI credit. Only click “Money received” once you can see it in the company account: it can’t be undone.',
        placement: 'right',
      },
      {
        target: 'admin-nav-businesses',
        title: 'Businesses',
        body: 'Every store and how far its setup is. Approve or suspend a store here. Suspend acts at once and emails the seller.',
        placement: 'right',
      },
      {
        target: 'admin-nav-features',
        title: 'Features',
        body: 'Switch features on or off for everyone or for one store, and show a notice across the site.',
        placement: 'right',
      },
      {
        target: 'admin-nav-guide',
        title: 'Team guide',
        body: 'Step-by-step notes on every admin page, including what can’t be undone.',
        placement: 'right',
      },
    ],
  },
];
