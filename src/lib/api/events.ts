import apiClient from './client';
import type { Product, SpringPage } from '@/types';

/** One day of an event, Lagos time: date "2026-12-12", times "10:00". */
export interface EventDay {
  date: string;
  startsAt: string;
  endsAt: string;
}

export type EventPhase = 'UNSCHEDULED' | 'UPCOMING' | 'OPEN_NOW' | 'LATER_TODAY' | 'BETWEEN' | 'ENDED';

export interface EventSchedule {
  phase: EventPhase;
  today: EventDay | null;
  next: EventDay | null;
}

export interface EventStore {
  id: number;
  uuid: string;
  name: string;
  slug: string;
  logo: string | null;
  description: string | null;
  productCount: number;
}

export interface PublicEvent {
  slug: string;
  name: string;
  description: string | null;
  venue: string | null;
  bannerUrl: string | null;
  days: EventDay[];
  schedule: EventSchedule;
  applications: { open: boolean; closeAt: string | null };
  stores: EventStore[];
  categories: { name: string; count: number }[];
}

export type EventStatus = 'DRAFT' | 'LIVE' | 'PAUSED';

export interface EventCounts {
  applied: number;
  approved: number;
  rejected: number;
  removed: number;
  /** Approved and ready to sell: what attendees see. */
  listed: number;
}

export interface OrganiserEvent {
  slug: string;
  name: string;
  description: string | null;
  venue: string | null;
  bannerUrl: string | null;
  status: EventStatus;
  applicationsOpen: boolean;
  applicationsCloseAt: string | null;
  acceptingApplications: boolean;
  days: EventDay[];
  schedule: EventSchedule;
  counts: EventCounts;
}

export type ParticipantStatus = 'APPLIED' | 'APPROVED' | 'REJECTED' | 'REMOVED' | 'WITHDRAWN';

export interface Participant {
  uuid: string;
  businessId: number;
  businessName: string;
  businessSlug: string;
  logo: string | null;
  ownerName: string | null;
  ownerEmail: string | null;
  ownerPhone: string | null;
  status: ParticipantStatus;
  note: string | null;
  reason: string | null;
  addedByOrganiser: boolean;
  appliedAt: string;
  decidedAt: string | null;
  onShelflydSince: string | null;
  newToShelflyd: boolean;
  setupCompleted: number;
  setupTotal: number;
  readyToSell: boolean;
  productCount: number;
  emailVerified: boolean;
  phoneVerified: boolean;
  idChecked: boolean;
  /** Approved and ready: attendees can see this store now. */
  listed: boolean;
}

export interface EventPerson {
  userId: number;
  name: string | null;
  email: string | null;
  you: boolean;
}

export interface EventPendingInvite {
  uuid: string;
  email: string;
  expiresAt: string;
  expired: boolean;
}

export interface EventTeam {
  organisers: EventPerson[];
  invites: EventPendingInvite[];
}

export interface BusinessMatch {
  businessId: number;
  name: string;
  slug: string;
  logo: string | null;
  participantStatus: ParticipantStatus | null;
}

export interface SellerEventView {
  slug: string;
  name: string;
  description: string | null;
  venue: string | null;
  bannerUrl: string | null;
  days: EventDay[];
  schedule: EventSchedule;
  acceptingApplications: boolean;
  applicationsCloseAt: string | null;
  closedReason: string | null;
  application: {
    status: ParticipantStatus;
    note: string | null;
    reason: string | null;
    appliedAt: string;
    decidedAt: string | null;
    addedByOrganiser: boolean;
  } | null;
  store: { name: string; readyToSell: boolean; productCount: number; setupCompleted: number; setupTotal: number };
  /** Only the store's owner can apply or withdraw. */
  owner: boolean;
}

export interface MyEvent {
  slug: string;
  name: string;
  bannerUrl: string | null;
  days: EventDay[];
  schedule: EventSchedule;
  /** For an organiser: the event's status. For a seller: their application's status. */
  status: string;
}

export interface JoinInfo {
  slug: string;
  name: string;
  description: string | null;
  venue: string | null;
  bannerUrl: string | null;
  days: EventDay[];
  schedule: EventSchedule;
  acceptingApplications: boolean;
  applicationsCloseAt: string | null;
  closedReason: string | null;
}

export interface AdminEventRow {
  id: number;
  slug: string;
  name: string;
  status: EventStatus;
  days: EventDay[];
  organisers: EventPerson[];
  invites: EventPendingInvite[];
  counts: EventCounts;
  createdAt: string | null;
}

export interface EventInvitePreview {
  eventName: string;
  eventSlug: string;
  bannerUrl: string | null;
  inviter: string | null;
  email: string;
  hasAccount: boolean;
  status: 'PENDING' | 'ACCEPTED' | 'CANCELLED' | 'EXPIRED';
  expiresAt: string;
}

export interface UpdateEventRequest {
  name?: string;
  description?: string;
  venue?: string;
  bannerUrl?: string;
  days?: EventDay[];
  applicationsOpen?: boolean;
  applicationsCloseAt?: string;
  clearApplicationsCloseAt?: boolean;
}

const enc = encodeURIComponent;

// ─── Selling at the event ───

export interface BusinessSales {
  businessId: number;
  name: string;
  logo: string | null;
  /** Their place at the event now (APPROVED, REMOVED…), null if they never applied. */
  status: ParticipantStatus | null;
  orders: number;
  sales: number;
  collectAtEvent: number;
}

export interface DaySales {
  date: string;
  /** One of the event's own days. */
  eventDay: boolean;
  /** Orders placed that day, and what their items came to. */
  orders: number;
  sales: number;
  /** "Collect at the event" orders to be collected that day. */
  collecting: number;
}

/** What the event market sold (cancelled orders left out). Amounts are items only, no delivery or fees. */
export interface EventSales {
  orders: number;
  sales: number;
  collectAtEvent: number;
  collected: number;
  byBusiness: BusinessSales[];
  byDay: DaySales[];
}

export interface SellerEventOrder {
  orderId: number;
  status: 'PROCESSING' | 'DISPATCHED' | 'COMPLETED' | 'CANCELLED' | null;
  buyerName: string | null;
  itemCount: number;
  itemsTotal: number | null;
  placedAt: string | null;
  /** "Collect at the event": the day, "2026-12-12". Null for orders delivered or collected from the store. */
  collectDay: string | null;
  readyForPickup: boolean;
}

export interface EventProducts {
  products: { id: number; name: string; image: string | null; shown: boolean }[];
  shown: number;
  hidden: number;
}

export const eventsApi = {
  // Public
  event: async (slug: string): Promise<PublicEvent> => (await apiClient.get(`/events/${enc(slug)}`)).data,
  products: async (slug: string, params: { page?: number; size?: number; category?: string; q?: string; store?: number }): Promise<SpringPage<Product>> =>
    (await apiClient.get(`/events/${enc(slug)}/products`, { params })).data,
  join: async (slug: string): Promise<JoinInfo> => (await apiClient.get(`/events/${enc(slug)}/join`)).data,

  // Sellers
  myApplications: async (): Promise<MyEvent[]> => (await apiClient.get('/business/events')).data,
  sellerView: async (slug: string): Promise<SellerEventView> => (await apiClient.get(`/business/events/${enc(slug)}`)).data,
  apply: async (slug: string, note: string, consent: boolean): Promise<SellerEventView> =>
    (await apiClient.post(`/business/events/${enc(slug)}/apply`, { note, consent })).data,
  withdraw: async (slug: string): Promise<SellerEventView> => (await apiClient.post(`/business/events/${enc(slug)}/withdraw`)).data,
  sellerOrders: async (slug: string): Promise<SellerEventOrder[]> => (await apiClient.get(`/business/events/${enc(slug)}/orders`)).data,
  sellerProducts: async (slug: string): Promise<EventProducts> => (await apiClient.get(`/business/events/${enc(slug)}/products`)).data,
  setSellerProducts: async (slug: string, hiddenProductIds: number[]): Promise<EventProducts> =>
    (await apiClient.put(`/business/events/${enc(slug)}/products`, { hiddenProductIds })).data,

  // Organisers
  organised: async (): Promise<MyEvent[]> => (await apiClient.get('/organiser/events')).data,
  organiserEvent: async (slug: string): Promise<OrganiserEvent> => (await apiClient.get(`/organiser/events/${enc(slug)}`)).data,
  update: async (slug: string, body: UpdateEventRequest): Promise<OrganiserEvent> =>
    (await apiClient.patch(`/organiser/events/${enc(slug)}`, body)).data,
  publish: async (slug: string): Promise<OrganiserEvent> => (await apiClient.post(`/organiser/events/${enc(slug)}/publish`)).data,
  sales: async (slug: string): Promise<EventSales> => (await apiClient.get(`/organiser/events/${enc(slug)}/sales`)).data,
  participants: async (slug: string): Promise<Participant[]> => (await apiClient.get(`/organiser/events/${enc(slug)}/participants`)).data,
  approve: async (slug: string, uuid: string) => apiClient.post(`/organiser/events/${enc(slug)}/participants/${uuid}/approve`),
  reject: async (slug: string, uuid: string, reason: string) =>
    apiClient.post(`/organiser/events/${enc(slug)}/participants/${uuid}/reject`, { reason }),
  remove: async (slug: string, uuid: string, reason: string) =>
    apiClient.post(`/organiser/events/${enc(slug)}/participants/${uuid}/remove`, { reason }),
  searchBusinesses: async (slug: string, q: string): Promise<BusinessMatch[]> =>
    (await apiClient.get(`/organiser/events/${enc(slug)}/businesses`, { params: { q } })).data,
  addBusiness: async (slug: string, businessId: number) =>
    apiClient.post(`/organiser/events/${enc(slug)}/participants`, { businessId }),
  team: async (slug: string): Promise<EventTeam> => (await apiClient.get(`/organiser/events/${enc(slug)}/team`)).data,
  inviteOrganiser: async (slug: string, email: string): Promise<EventTeam> =>
    (await apiClient.post(`/organiser/events/${enc(slug)}/team/invites`, { email })).data,
  cancelInvite: async (slug: string, uuid: string): Promise<EventTeam> =>
    (await apiClient.delete(`/organiser/events/${enc(slug)}/team/invites/${uuid}`)).data,

  // Organiser invite link
  invitePreview: async (token: string): Promise<EventInvitePreview> =>
    (await apiClient.get('/event-invites/preview', { params: { token } })).data,
  acceptInvite: async (token: string): Promise<MyEvent> => (await apiClient.post('/event-invites/accept', { token })).data,
};

export const adminEventsApi = {
  list: async (): Promise<AdminEventRow[]> => (await apiClient.get('/admin/events')).data,
  create: async (body: { name: string; slug: string; organiserEmail: string }): Promise<AdminEventRow> =>
    (await apiClient.post('/admin/events', body)).data,
  invite: async (id: number, email: string): Promise<AdminEventRow> => (await apiClient.post(`/admin/events/${id}/invites`, { email })).data,
  cancelInvite: async (id: number, uuid: string): Promise<AdminEventRow> => (await apiClient.delete(`/admin/events/${id}/invites/${uuid}`)).data,
  removeOrganiser: async (id: number, userId: number): Promise<AdminEventRow> =>
    (await apiClient.delete(`/admin/events/${id}/organisers/${userId}`)).data,
  setPaused: async (id: number, paused: boolean): Promise<AdminEventRow> =>
    (await apiClient.patch(`/admin/events/${id}/paused`, { paused })).data,
};
