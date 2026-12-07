import type { EventDay, EventSchedule, ParticipantStatus } from '@/lib/api/events';
import { APP_DOMAIN } from '@/lib/storefront/url';

/**
 * Showing an event's days and where it stands, the same way on every page. Days are stored as Lagos dates and
 * times ("2026-12-12", "10:00") and shown as they are: no time-zone conversion, so a visitor abroad still sees the
 * event's own times.
 */

// Written out by hand rather than with Intl: the server and browsers format "en-GB" dates slightly differently
// ("Fri, 18 Dec" vs "Fri 18 Dec"), and the page must read the same in both.
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const asDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const weekdayDay = (d: Date) => `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()}`;

/** "Fri 18 Dec", or "Fri 18 Dec 2026" */
export function dayLabel(day: EventDay | string, withYear = false): string {
  const d = asDate(typeof day === 'string' ? day : day.date);
  return `${weekdayDay(d)} ${MONTHS[d.getUTCMonth()]}${withYear ? ` ${d.getUTCFullYear()}` : ''}`;
}

/** "10:00–18:00" */
export const hoursLabel = (day: EventDay) => `${day.startsAt}–${day.endsAt}`;

/** "Fri 12 Dec · 10:00–18:00" */
export const dayWithHours = (day: EventDay) => `${dayLabel(day)} · ${hoursLabel(day)}`;

/** A short line for all the days: "Fri 12 Dec", "Fri 12 – Sun 14 Dec", or "Fri 12, Sun 14 Dec" for days apart. */
export function daysSummary(days: EventDay[]): string {
  if (!days.length) return 'Dates to be announced';
  if (days.length === 1) return dayLabel(days[0], true);
  const first = asDate(days[0].date);
  const last = asDate(days[days.length - 1].date);
  const consecutive = days.every((d, i) => i === 0 || asDate(d.date).getTime() - asDate(days[i - 1].date).getTime() === 86_400_000);
  const sameMonth = first.getUTCMonth() === last.getUTCMonth() && first.getUTCFullYear() === last.getUTCFullYear();
  const short = weekdayDay;
  const year = last.getUTCFullYear();
  if (consecutive) {
    return sameMonth ? `${short(first)} – ${dayLabel(days[days.length - 1])} ${year}` : `${dayLabel(days[0])} – ${dayLabel(days[days.length - 1])} ${year}`;
  }
  if (sameMonth && days.length <= 4) {
    return `${days.slice(0, -1).map((d) => short(asDate(d.date))).join(', ')} & ${dayLabel(days[days.length - 1])} ${year}`;
  }
  return `${days.length} days, ${dayLabel(days[0])} – ${dayLabel(days[days.length - 1])} ${year}`;
}

export type PhaseTone = 'live' | 'soon' | 'ended' | 'muted';

/** Where the event stands, for a badge: "Open now until 18:00", "Next: Sat 13 Dec", "Ended". */
export function phaseBadge(schedule: EventSchedule): { label: string; tone: PhaseTone } {
  switch (schedule.phase) {
    case 'OPEN_NOW':
      return { label: `Open now until ${schedule.today?.endsAt ?? ''}`.trim(), tone: 'live' };
    case 'LATER_TODAY':
      return { label: `Today from ${schedule.today?.startsAt ?? ''}`.trim(), tone: 'soon' };
    case 'BETWEEN':
      return { label: schedule.next ? `Next day: ${dayWithHours(schedule.next)}` : 'Between event days', tone: 'soon' };
    case 'UPCOMING':
      return { label: schedule.next ? `Starts ${dayLabel(schedule.next)}` : 'Coming up', tone: 'soon' };
    case 'ENDED':
      return { label: 'This event has ended', tone: 'ended' };
    default:
      return { label: 'Dates to be announced', tone: 'muted' };
  }
}

export const PHASE_TONE_CLASS: Record<PhaseTone, string> = {
  live: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  soon: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  ended: 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300',
  muted: 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300',
};

export const PARTICIPANT_STATUS: Record<ParticipantStatus, { label: string; className: string }> = {
  APPLIED: { label: 'Applied', className: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
  APPROVED: { label: 'Approved', className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
  REJECTED: { label: 'Rejected', className: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300' },
  REMOVED: { label: 'Removed', className: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300' },
  WITHDRAWN: { label: 'Withdrew', className: 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300' },
};

/** The paths: the attendee market, and the join link businesses use to apply. Both live on the marketplace. */
export const marketPath = (slug: string) => `/events/${slug}`;
export const joinPath = (slug: string) => `/events/${slug}/join`;

/** A full address to share (posters, WhatsApp): this site's own address on localhost and staging, www.shelflyd.com otherwise. */
export function shareUrl(path: string): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.localhost') || host.endsWith('.railway.app') || host.endsWith('.vercel.app')) {
      return `${window.location.origin}${path}`;
    }
  }
  return `https://www.${APP_DOMAIN}${path}`;
}
