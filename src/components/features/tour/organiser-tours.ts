import type { Tour } from './types';

/** The tour of an organiser's event dashboard (/organiser/<event>). */
export const ORGANISER_TOURS: Tour[] = [
  {
    id: 'organiser-event',
    matches: (pathname) => /^\/organiser\/[^/]+$/.test(pathname) && pathname !== '/organiser/invite',
    auto: true,
    steps: [
      {
        title: 'Welcome to your event',
        body: 'This is where you run your event market: set it up, choose which businesses sell, and follow sales. Here’s a quick look around.',
      },
      {
        target: 'event-checklist',
        title: 'Get your event ready',
        body: 'Work down this list: add the days and venue, then publish. Your links only start working once the event is published.',
        placement: 'left',
      },
      {
        target: 'event-links',
        title: 'Links to share',
        body: 'Send the first link to businesses so they can apply to sell. Put the second on your posters and socials so attendees can shop. Each has a QR code you can download.',
      },
      {
        target: 'event-numbers',
        title: 'Who’s selling',
        body: 'Applications waiting for you, businesses you’ve approved, and how many are ready and showing in the market.',
      },
      {
        target: 'event-tab-businesses',
        title: 'Businesses',
        body: 'Review applications here: approve or decline each business, or add one that already sells on Shelflyd.',
      },
      {
        target: 'event-tab-details',
        title: 'Event details',
        body: 'Name, venue, banner, the event days and opening hours, and whether applications are open.',
      },
      {
        target: 'event-tab-sales',
        title: 'Sales',
        body: 'Orders and sales from your event market, by business and by day, including what’s to be collected at the event.',
      },
      {
        target: 'help',
        title: 'Help is always here',
        body: 'Open Help to see this tour again or read the organiser guide.',
      },
    ],
  },
];
