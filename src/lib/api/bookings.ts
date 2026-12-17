import apiClient from './client';

/** Service bookings: a store's services, open times, booking and paying, and managing a booking. Times are ISO strings (UTC). */

export type LocationMode = 'AT_BUSINESS' | 'AT_CUSTOMER' | 'ONLINE';
export type BookingStatus = 'HELD' | 'CONFIRMED' | 'COMPLETED' | 'NO_SHOW' | 'CANCELLED' | 'EXPIRED';

export interface ServiceOption {
  id: number;
  name: string;
  staffId: number | null;
  staffName: string | null;
  staffRole: string | null;
  staffPhoto: string | null;
  durationMinutes: number;
  price: number;
}

export interface ServiceAddon {
  id: number;
  name: string;
  durationMinutes: number;
  price: number;
}

export interface PaymentTerms {
  plan: 'FULL' | 'DEPOSIT';
  depositType: 'PERCENT' | 'FIXED' | null;
  depositValue: number | null;
  allowPayInFull: boolean;
  cancelCutoffHours: number;
}

export interface BookableService {
  id: number;
  name: string;
  description: string | null;
  group: string | null;
  images: string[];
  locationMode: LocationMode;
  kind: 'APPOINTMENT' | 'CLASS';
  capacity: number | null;
  hidden: boolean;
  fromPrice: number | null;
  minDuration: number;
  maxDuration: number;
  options: ServiceOption[];
  addons: ServiceAddon[];
  questions: string[];
  payment: PaymentTerms;
  ownPaymentPlan: 'FULL' | 'DEPOSIT' | null;
  ownDepositType: 'PERCENT' | 'FIXED' | null;
  ownDepositValue: number | null;
}

export interface StaffMember {
  id: number;
  name: string;
  role: string | null;
  photo: string | null;
  bio: string | null;
}

export interface StoreServices {
  enabled: boolean;
  services: BookableService[];
  staff: StaffMember[];
  beforeYouCome: string | null;
}

export interface SlotDay {
  date: string;
  times: string[];
}

export interface Slots {
  durationMinutes: number;
  timezone: string;
  days: SlotDay[];
}

export interface ClassSession {
  id: number;
  start: string;
  end: string;
  capacity: number;
  seatsLeft: number;
  staffId: number | null;
}

export interface BookRequest {
  serviceId: number;
  optionId?: number;
  addonIds?: number[];
  start?: string;
  sessionId?: number;
  payInFull?: boolean;
  name: string;
  phone: string;
  address?: string;
  note?: string;
  answers?: string[];
}

export interface BookResult {
  bookingId: number;
  code: string;
  reference: string;
  url: string;
  holdExpiresAt: string;
  payNow: number;
  balanceDue: number;
}

export interface BookingView {
  id: number;
  code: string;
  status: BookingStatus;
  serviceId: number;
  serviceName: string;
  optionName: string | null;
  staffId: number | null;
  staffName: string | null;
  addons: { name: string; price: number; durationMinutes: number }[];
  locationMode: LocationMode | null;
  start: string;
  end: string;
  durationMinutes: number;
  customerName: string;
  customerPhone: string | null;
  customerEmail: string | null;
  address: string | null;
  note: string | null;
  answers: { question: string; answer: string }[];
  total: number;
  paidOnline: number;
  balanceDue: number;
  balancePaidAt: string | null;
  paymentPlan: 'FULL' | 'DEPOSIT' | null;
  freeUntil: string;
  cancelledAt: string | null;
  cancelledBy: 'CUSTOMER' | 'PROVIDER' | 'SYSTEM' | null;
  cancelReason: string | null;
  refundStatus: string | null;
  refundAmount: number | null;
}

export interface CustomerBooking {
  booking: BookingView;
  storeName: string;
  storeSlug: string;
  storeLogo: string | null;
  storeAddress: string | null;
  beforeYouCome: string | null;
  canChange: boolean;
  canCancel: boolean;
  manageToken: string;
}

export const bookingsApi = {
  services: async (slug: string): Promise<StoreServices> => (await apiClient.get(`/storefront/${slug}/services`)).data,
  nextOpenings: async (slug: string): Promise<Record<string, string>> => (await apiClient.get(`/storefront/${slug}/services/next`)).data,
  slots: async (slug: string, serviceId: number, optionId: number | undefined, addonIds: number[], from: string | undefined, days = 7): Promise<Slots> =>
    (await apiClient.get(`/storefront/${slug}/services/${serviceId}/slots`, {
      params: { optionId, addonIds: addonIds.length ? addonIds.join(',') : undefined, from, days },
    })).data,
  sessions: async (slug: string, serviceId: number): Promise<ClassSession[]> =>
    (await apiClient.get(`/storefront/${slug}/services/${serviceId}/sessions`)).data,
  book: async (slug: string, body: BookRequest): Promise<BookResult> => (await apiClient.post(`/storefront/${slug}/bookings`, body)).data,
  byPayment: async (reference: string): Promise<CustomerBooking> => (await apiClient.get(`/bookings/by-payment/${encodeURIComponent(reference)}`)).data,
  mine: async (): Promise<CustomerBooking[]> => (await apiClient.get('/bookings/mine')).data,
  manage: async (token: string): Promise<CustomerBooking> => (await apiClient.get(`/bookings/manage/${token}`)).data,
  manageSlots: async (token: string, from: string | undefined, days = 7): Promise<Slots> =>
    (await apiClient.get(`/bookings/manage/${token}/slots`, { params: { from, days } })).data,
  cancel: async (token: string, reason?: string): Promise<CustomerBooking> =>
    (await apiClient.post(`/bookings/manage/${token}/cancel`, { reason: reason || undefined })).data,
  reschedule: async (token: string, start: string): Promise<CustomerBooking> =>
    (await apiClient.post(`/bookings/manage/${token}/reschedule`, { start })).data,
};

// ─── Formatting (all in Lagos time) ─────────────────────────────────────────

const TZ = 'Africa/Lagos';

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: TZ }).format(new Date(iso))
    .replace(/\s/g, '').toLowerCase();
}

export function formatDay(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ }).format(new Date(iso));
}

export function formatShortDay(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: TZ }).format(new Date(iso));
}

/** "Today, 2:30pm", "Tomorrow, 10:00am", or "Sat 20 Dec, 9:00am". */
export function formatWhenShort(iso: string): string {
  const d = new Date(iso);
  const day = (x: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(x);
  const today = day(new Date());
  const tomorrow = day(new Date(Date.now() + 86_400_000));
  const label = day(d) === today ? 'Today' : day(d) === tomorrow ? 'Tomorrow' : formatShortDay(iso);
  return `${label}, ${formatTime(iso)}`;
}

/** "1h 45m", "2h", "30m". */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h}h` : '', m ? `${m}m` : ''].filter(Boolean).join(' ') || '0m';
}

/** What to pay now under these terms (mirrors the server): everything, or the deposit (at least ₦100, at most the total). */
export function payNow(total: number, terms: PaymentTerms, payInFull: boolean): number {
  if (terms.plan !== 'DEPOSIT' || (payInFull && terms.allowPayInFull) || terms.depositValue == null) return total;
  const deposit = terms.depositType === 'FIXED' ? terms.depositValue : Math.round((total * terms.depositValue) / 100);
  return Math.min(total, Math.max(100, deposit));
}

export const LOCATION_LABEL: Record<LocationMode, string> = {
  AT_BUSINESS: 'At our place',
  AT_CUSTOMER: 'At your place',
  ONLINE: 'Online',
};
