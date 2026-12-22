import apiClient from './client';

// ─── Measurements ───────────────────────────────────────────────────────────

export interface MeasureEntry {
  label: string;
  value: string;
}

export interface MeasureSet {
  id: number;
  personId: number;
  garment: string;
  unit: 'IN' | 'CM';
  values: MeasureEntry[];
  notes: string | null;
  takenAt: string;
  takenByBusinessId: number | null;
  /** The store's name, or "You" when the customer measured themself. */
  takenBy: string;
}

export interface MeasuredPerson {
  id: number;
  name: string;
  relation: string | null;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  claimed: boolean;
  latest: MeasureSet[];
  setCount: number;
  lastMeasured: string | null;
}

export interface MeasureTemplate {
  id?: number;
  name: string;
  fields: string[];
}

export interface SaveSet {
  garment: string;
  unit: 'IN' | 'CM';
  values: MeasureEntry[];
  notes?: string;
}

export interface MyPerson {
  ids: number[];
  name: string;
  relation: string | null;
  latest: MeasureSet[];
  history: MeasureSet[];
  access: { businessId: number; name: string; slug: string; took: boolean; since: string | null }[];
}

export const measurementsApi = {
  templates: async (): Promise<MeasureTemplate[]> => (await apiClient.get('/business/measurements/templates')).data,
  saveTemplates: async (list: MeasureTemplate[]): Promise<MeasureTemplate[]> =>
    (await apiClient.put('/business/measurements/templates', list.map(({ name, fields }) => ({ name, fields })))).data,
  people: async (q?: string): Promise<MeasuredPerson[]> => (await apiClient.get('/business/measurements/people', { params: { q: q || undefined } })).data,
  person: async (id: number): Promise<{ person: MeasuredPerson; history: MeasureSet[] }> => (await apiClient.get(`/business/measurements/people/${id}`)).data,
  addPerson: async (body: { contactName: string; phone?: string; email?: string; name?: string; relation?: string }): Promise<MeasuredPerson> =>
    (await apiClient.post('/business/measurements/people', body)).data,
  addSet: async (personId: number, body: SaveSet): Promise<MeasureSet> => (await apiClient.post(`/business/measurements/people/${personId}/sets`, body)).data,

  // The customer's own.
  mine: async (): Promise<MyPerson[]> => (await apiClient.get('/measurements/mine')).data,
  addMyPerson: async (body: { name: string; relation?: string }): Promise<MyPerson> => (await apiClient.post('/measurements/mine/people', body)).data,
  addMySet: async (personId: number, body: SaveSet): Promise<MeasureSet> => (await apiClient.post(`/measurements/mine/people/${personId}/sets`, body)).data,
  share: async (personIds: number[], storeSlug: string): Promise<MyPerson[]> => (await apiClient.post('/measurements/mine/share', { personIds, storeSlug })).data,
  unshare: async (personIds: number[], businessId: number): Promise<MyPerson[]> => (await apiClient.post('/measurements/mine/unshare', { personIds, businessId })).data,
  link: async (personIds: number[]): Promise<{ token: string; url: string; expiresAt: string }> => (await apiClient.post('/measurements/mine/link', { personIds })).data,
  claim: async (token: string): Promise<MyPerson[]> => (await apiClient.post(`/measurements/claim/${token}`)).data,
  shared: async (token: string): Promise<{ name: string; latest: MeasureSet[]; expiresAt: string }> => (await apiClient.get(`/measurements/shared/${token}`)).data,
};

// ─── Custom orders ──────────────────────────────────────────────────────────

export type CustomOrderStatus = 'SENT' | 'ACTIVE' | 'DONE' | 'CANCELLED';

export interface OrderStage {
  name: string;
  reachedAt: string | null;
  current: boolean;
  done: boolean;
}

export interface OrderUpdate {
  id: number;
  text: string;
  photo: string | null;
  stage: string | null;
  at: string | null;
}

export interface CustomOrder {
  id: number;
  code: string;
  trackUrl: string;
  status: CustomOrderStatus;
  customerName: string;
  customerPhone: string | null;
  customerEmail: string | null;
  personId: number | null;
  title: string;
  designNotes: string | null;
  photos: string[];
  fabricBy: 'CUSTOMER' | 'STORE';
  fabricNote: string | null;
  neededBy: string | null;
  readyBy: string | null;
  total: number;
  deposit: number;
  balance: number;
  depositPaidAt: string | null;
  balancePaidAt: string | null;
  paidClaim: 'DEPOSIT' | 'BALANCE' | null;
  paidClaimAt: string | null;
  stageIndex: number;
  stages: OrderStage[];
  updates: OrderUpdate[];
  measurements: MeasureSet[];
  acceptedAt: string | null;
  createdAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  late: boolean;
  /** Set when this is a guest's outfit in an aso-ebi group. */
  groupId: number | null;
  groupLabel: string | null;
  packageName: string | null;
  measureHow: MeasureHow | null;
  guestLocation: string | null;
  /** Whether the order has measurements saved with it (the list views leave the sets out). */
  measured: boolean;
  /** Set when ordered from one of the store's made-to-measure styles. */
  styleId: number | null;
  rush: boolean;
  rushFee: number | null;
}

export interface SaveOrder {
  personId?: number | null;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  title: string;
  designNotes?: string;
  photos?: string[];
  fabricBy: 'CUSTOMER' | 'STORE';
  fabricNote?: string;
  neededBy?: string | null;
  readyBy?: string | null;
  total: number;
  deposit?: number | null;
  send: boolean;
}

export interface OrderSettings {
  stages: string[];
  depositPercent: number;
  /** Outfits a week by ready date; null = no limit. Left out when saving = keep as it is. */
  weeklyCapacity?: number | null;
  rushPercent?: number;
  rushMinDays?: number;
}

export interface TrackedOrder {
  code: string;
  token: string;
  status: CustomOrderStatus;
  storeName: string;
  storeSlug: string;
  storeLogo: string | null;
  customerFirstName: string;
  title: string;
  designNotes: string | null;
  photos: string[];
  fabricBy: 'CUSTOMER' | 'STORE';
  fabricNote: string | null;
  neededBy: string | null;
  readyBy: string | null;
  total: number;
  deposit: number;
  balance: number;
  depositPaidAt: string | null;
  balancePaidAt: string | null;
  paidClaim: 'DEPOSIT' | 'BALANCE' | null;
  paidClaimAt: string | null;
  accepted: boolean;
  stages: OrderStage[];
  updates: OrderUpdate[];
  measurements: MeasureSet[];
  bank: BankDetails | null;
  cancelReason: string | null;
  /** The aso-ebi group this outfit belongs to, if any. */
  group: string | null;
  packageName: string | null;
  measureHow: MeasureHow | null;
  rush: boolean;
  rushFee: number | null;
}

export type BankDetails = { bankName: string | null; accountNumber: string; accountName: string | null; note: string | null };

export const customOrdersApi = {
  board: async (): Promise<CustomOrder[]> => (await apiClient.get('/business/custom-orders')).data,
  one: async (id: number): Promise<CustomOrder> => (await apiClient.get(`/business/custom-orders/${id}`)).data,
  create: async (body: SaveOrder): Promise<CustomOrder> => (await apiClient.post('/business/custom-orders', body)).data,
  update: async (id: number, body: SaveOrder): Promise<CustomOrder> => (await apiClient.put(`/business/custom-orders/${id}`, body)).data,
  stage: async (id: number, index: number): Promise<CustomOrder> => (await apiClient.post(`/business/custom-orders/${id}/stage`, { index })).data,
  postUpdate: async (id: number, body: { text: string; photo?: string | null; tellCustomer: boolean }): Promise<CustomOrder> =>
    (await apiClient.post(`/business/custom-orders/${id}/updates`, body)).data,
  depositReceived: async (id: number): Promise<CustomOrder> => (await apiClient.post(`/business/custom-orders/${id}/deposit-received`)).data,
  balanceReceived: async (id: number): Promise<CustomOrder> => (await apiClient.post(`/business/custom-orders/${id}/balance-received`)).data,
  refreshMeasurements: async (id: number): Promise<CustomOrder> => (await apiClient.post(`/business/custom-orders/${id}/measurements`)).data,
  cancel: async (id: number, body: { reason?: string; tellCustomer: boolean }): Promise<CustomOrder> =>
    (await apiClient.post(`/business/custom-orders/${id}/cancel`, body)).data,
  resend: async (id: number): Promise<CustomOrder> => (await apiClient.post(`/business/custom-orders/${id}/resend`)).data,
  settings: async (): Promise<OrderSettings> => (await apiClient.get('/business/custom-orders/settings')).data,
  saveSettings: async (body: OrderSettings): Promise<OrderSettings> => (await apiClient.put('/business/custom-orders/settings', body)).data,

  // The customer's side.
  track: async (token: string): Promise<TrackedOrder> => (await apiClient.get(`/custom-orders/track/${token}`)).data,
  accept: async (token: string): Promise<TrackedOrder> => (await apiClient.post(`/custom-orders/track/${token}/accept`)).data,
  paid: async (token: string, what: 'DEPOSIT' | 'BALANCE'): Promise<TrackedOrder> => (await apiClient.post(`/custom-orders/track/${token}/paid`, { what })).data,
  mine: async (): Promise<TrackedOrder[]> => (await apiClient.get('/custom-orders/mine')).data,
};

// ─── Aso-ebi ────────────────────────────────────────────────────────────────

/** How a guest gives their measurements: saved ones, measured themselves, or in person. */
export type MeasureHow = 'SAVED' | 'SELF' | 'VISIT';

export interface AsoEbiPackage {
  key: string;
  name: string;
  note: string | null;
  price: number;
  fabricByStore: boolean;
}

export interface AsoEbiStats {
  joined: number;
  expected: number | null;
  paid: number;
  toConfirm: number;
  measured: number;
  waitingToMeasure: number;
  fabricYards: number | null;
  due: number;
  received: number;
}

export interface AsoEbiGroup {
  id: number;
  code: string;
  status: 'OPEN' | 'CLOSED';
  open: boolean;
  joinUrl: string;
  coordinatorUrl: string;
  label: string;
  title: string;
  groupName: string | null;
  styleNotes: string | null;
  photos: string[];
  eventDate: string | null;
  joinBy: string | null;
  readyBy: string | null;
  coordinatorName: string | null;
  coordinatorPhone: string | null;
  expectedCount: number | null;
  garments: string[];
  packages: AsoEbiPackage[];
  payPercent: number;
  fabricYardsEach: number | null;
  collectNote: string | null;
  stats: AsoEbiStats;
  stages: string[];
  guests: CustomOrder[];
  createdAt: string | null;
}

export interface SaveGroup {
  title: string;
  groupName?: string;
  styleNotes?: string;
  photos: string[];
  eventDate?: string | null;
  joinBy?: string | null;
  readyBy?: string | null;
  coordinatorName?: string;
  coordinatorPhone?: string;
  expectedCount?: number | null;
  garments: string[];
  packages: { name: string; note?: string; price: number; fabricByStore: boolean }[];
  payPercent: number;
  fabricYardsEach?: number | null;
  collectNote?: string;
}

export interface PublicGroup {
  code: string;
  storeName: string;
  storeSlug: string;
  storeLogo: string | null;
  label: string;
  title: string;
  groupName: string | null;
  styleNotes: string | null;
  photos: string[];
  eventDate: string | null;
  joinBy: string | null;
  readyBy: string | null;
  coordinatorFirstName: string | null;
  joined: number;
  expectedCount: number | null;
  packages: AsoEbiPackage[];
  payPercent: number;
  forms: { name: string; fields: string[] }[];
  bank: BankDetails | null;
  collectNote: string | null;
  open: boolean;
  closedReason: string | null;
}

export interface JoinGroup {
  name: string;
  phone: string;
  email?: string;
  location?: string;
  packageKey: string;
  measureHow: MeasureHow;
  personId?: number | null;
  sets?: SaveSet[];
}

export interface CoordinatorView {
  storeName: string;
  storeSlug: string;
  storeLogo: string | null;
  label: string;
  eventDate: string | null;
  joinBy: string | null;
  joinUrl: string;
  expectedCount: number | null;
  joined: number;
  paid: number;
  open: boolean;
  guests: { name: string; packageName: string | null; joinedAt: string | null; paid: boolean; saidPaid: boolean; measured: boolean; cancelled: boolean }[];
}

export const asoEbiApi = {
  list: async (): Promise<AsoEbiGroup[]> => (await apiClient.get('/business/aso-ebi')).data,
  one: async (id: number): Promise<AsoEbiGroup> => (await apiClient.get(`/business/aso-ebi/${id}`)).data,
  create: async (body: SaveGroup): Promise<AsoEbiGroup> => (await apiClient.post('/business/aso-ebi', body)).data,
  update: async (id: number, body: SaveGroup): Promise<AsoEbiGroup> => (await apiClient.put(`/business/aso-ebi/${id}`, body)).data,
  setOpen: async (id: number, open: boolean): Promise<AsoEbiGroup> => (await apiClient.post(`/business/aso-ebi/${id}/status`, { open })).data,
  moveAll: async (id: number, stage: string, paidOnly: boolean): Promise<AsoEbiGroup> => (await apiClient.post(`/business/aso-ebi/${id}/stage`, { stage, paidOnly })).data,
  remind: async (id: number): Promise<{ emailed: number; withoutEmail: number }> => (await apiClient.post(`/business/aso-ebi/${id}/remind`)).data,

  // Public: the guests' join link and the coordinator's link.
  group: async (token: string): Promise<PublicGroup> => (await apiClient.get(`/aso-ebi/${token}`)).data,
  join: async (token: string, body: JoinGroup): Promise<TrackedOrder> => (await apiClient.post(`/aso-ebi/${token}/join`, body)).data,
  coordinator: async (token: string): Promise<CoordinatorView> => (await apiClient.get(`/aso-ebi/coordinator/${token}`)).data,
};

// ─── Made-to-measure styles ─────────────────────────────────────────────────

export interface CustomStyle {
  id: number;
  name: string;
  description: string | null;
  photos: string[];
  options: AsoEbiPackage[];
  garments: string[];
  workDays: number;
  listed: boolean;
  fromPrice: number;
  /** The first date it can be ready, given the store's weekly capacity. */
  earliest: string;
}

export interface SaveStyle {
  name: string;
  description?: string;
  photos: string[];
  options: { name: string; note?: string; price: number; fabricByStore: boolean }[];
  garments: string[];
  workDays: number;
  listed: boolean;
}

export interface StyleTerms {
  depositPercent: number;
  rushPercent: number;
  rushMinDays: number;
  /** Today in the store's time zone, "2026-12-22". */
  today: string;
}

export interface StyleOrder {
  optionKey: string;
  neededBy?: string | null;
  name: string;
  phone: string;
  email?: string;
  location?: string;
  measureHow: MeasureHow;
  personId?: number | null;
  sets?: SaveSet[];
  notes?: string;
}

export const stylesApi = {
  mine: async (): Promise<CustomStyle[]> => (await apiClient.get('/business/custom-styles')).data,
  capacity: async (): Promise<{ weekStart: string; booked: number; capacity: number | null }[]> => (await apiClient.get('/business/custom-styles/capacity')).data,
  create: async (body: SaveStyle): Promise<CustomStyle> => (await apiClient.post('/business/custom-styles', body)).data,
  update: async (id: number, body: SaveStyle): Promise<CustomStyle> => (await apiClient.put(`/business/custom-styles/${id}`, body)).data,
  remove: async (id: number): Promise<void> => { await apiClient.delete(`/business/custom-styles/${id}`); },

  // The store's page.
  storeStyles: async (slug: string): Promise<{ storeName: string; terms: StyleTerms; styles: CustomStyle[] }> => (await apiClient.get(`/custom-styles/${slug}`)).data,
  style: async (slug: string, id: number): Promise<{ storeName: string; storeSlug: string; terms: StyleTerms; style: CustomStyle; forms: { name: string; fields: string[] }[] }> =>
    (await apiClient.get(`/custom-styles/${slug}/${id}`)).data,
  order: async (slug: string, id: number, body: StyleOrder): Promise<TrackedOrder> => (await apiClient.post(`/custom-styles/${slug}/${id}/order`, body)).data,
};

/** Adds days to "2026-12-22". */
export function addDays(ymd: string, n: number): string {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * The same rule the server uses: with time to spare it's promised two days before they need it (never before the
 * earliest date); sooner than the earliest needs a rush fee and the store's fewest rush days.
 */
export function quoteStyle(terms: StyleTerms, earliest: string, neededBy: string | null, price: number):
  { possible: boolean; rush: boolean; readyBy: string | null; rushFee: number; problem: string | null } {
  if (!neededBy) return { possible: true, rush: false, readyBy: earliest, rushFee: 0, problem: null };
  if (neededBy >= earliest) {
    const r = addDays(neededBy, -2);
    return { possible: true, rush: false, readyBy: r < earliest ? earliest : r, rushFee: 0, problem: null };
  }
  const soonest = addDays(terms.today, Math.max(1, terms.rushMinDays));
  if (terms.rushPercent <= 0) return { possible: false, rush: false, readyBy: null, rushFee: 0, problem: `The earliest it can be ready is ${shortDay(earliest)}.` };
  if (neededBy < soonest) return { possible: false, rush: false, readyBy: null, rushFee: 0, problem: `That's too soon. The soonest, with a rush fee, is ${shortDay(soonest)}.` };
  const r = addDays(neededBy, -1);
  return { possible: true, rush: true, readyBy: r < soonest ? neededBy : r, rushFee: Math.round((price * terms.rushPercent) / 100), problem: null };
}

/** The path part of a link the API built (it may point at another host), for moving within the app. */
export function pathOf(url: string): string {
  try { return new URL(url).pathname; } catch { return url; }
}

// ─── Shared helpers ─────────────────────────────────────────────────────────

const TZ = 'Africa/Lagos';

/** "Fri 16 Jan" from "2027-01-16". */
export function shortDay(ymd: string | null | undefined): string {
  if (!ymd) return '';
  return new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${ymd}T12:00:00Z`));
}

/** "3 Jan 2027" from an instant. */
export function dayOf(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ }).format(new Date(iso));
}

/** "08031234567" → "2348031234567" for a WhatsApp link (Nigerian numbers), else the digits as they are. */
export function waNumber(phone: string): string {
  const d = phone.replace(/\D/g, '');
  return d.startsWith('0') && d.length === 11 ? `234${d.slice(1)}` : d;
}

export const unitLabel = (u: 'IN' | 'CM') => (u === 'CM' ? 'cm' : 'in');
