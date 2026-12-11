import apiClient from './client';
import type {
  BusinessSetup,
  Business,
  BusinessStats,
  RegisterBusinessRequest,
  UpdateBusinessStatusRequest,
  PagedProducts,
  PagedOrders,
  PagedPayments,
  PaymentSummary,
  RevenueDataPoint,
  SetupStatus,
  Order,
  OrderItem,
} from '@/types';
import type { TransferForSeller } from './transfers';
import type { PlatformPaymentRow } from './platform-payments';
import type { MyEvent } from './events';

export const businessesApi = {
  // Public
  listAll: async (): Promise<Business[]> => {
    const res = await apiClient.get('/businesses');
    return res.data;
  },

  getById: async (id: number): Promise<Business> => {
    const res = await apiClient.get(`/businesses/${id}`);
    return res.data;
  },

  register: async (data: RegisterBusinessRequest): Promise<Business> => {
    const res = await apiClient.post('/businesses/register', data);
    return res.data;
  },

  // Owner
  getProfile: async (): Promise<Business> => {
    const res = await apiClient.get('/business/profile');
    return res.data;
  },

  getProducts: async (page = 0, size = 15): Promise<PagedProducts> => {
    const res = await apiClient.get('/business/products', { params: { page, size } });
    return res.data;
  },

  /** `status`: OPEN (still to act on), one status, or leave out for all orders. */
  getOrders: async (page = 0, size = 15, status?: string): Promise<PagedOrders> => {
    const res = await apiClient.get('/business/orders', { params: { page, size, ...(status && status !== 'ALL' && { status }) } });
    return res.data;
  },

  getPayments: async (page = 0, size = 15): Promise<PagedPayments> => {
    const res = await apiClient.get('/business/payments', { params: { page, size } });
    return res.data;
  },

  getPaymentsSummary: async (): Promise<PaymentSummary> => {
    const res = await apiClient.get('/business/payments/summary');
    return res.data;
  },

  /** Re-checks a payment directly with its gateway — recovers a stuck payment even if the
   * buyer never revisits the success page themselves. */
  resyncPayment: async (reference: string): Promise<{ status: string; paid: boolean }> => {
    const res = await apiClient.post(`/business/payments/${reference}/resync`);
    return res.data;
  },

  getStats: async (): Promise<BusinessStats> => {
    const res = await apiClient.get('/business/stats');
    return res.data;
  },

  /** Which store-setup steps are done (store, product, payout, pickup address, logo). */
  getSetupStatus: async (): Promise<SetupStatus> => {
    const res = await apiClient.get('/business/setup-status');
    return res.data;
  },

  getRevenueHistory: async (days = 30): Promise<RevenueDataPoint[]> => {
    const res = await apiClient.get('/business/stats/revenue', { params: { days } });
    return res.data;
  },

  // Admin
  adminListAll: async (): Promise<Business[]> => {
    const res = await apiClient.get('/admin/businesses');
    return res.data;
  },

  /** Every store's setup progress (payout account, products, pickup address, logo). */
  adminSetup: async (): Promise<BusinessSetup[]> => {
    const res = await apiClient.get('/admin/businesses/setup');
    return res.data;
  },

  adminUpdateStatus: async (id: number, data: UpdateBusinessStatusRequest): Promise<Business> => {
    const res = await apiClient.patch(`/admin/businesses/${id}/status`, data);
    return res.data;
  },

  /** One store in full, for the admin's business page. */
  adminOverview: async (id: number): Promise<AdminBusinessOverview> => {
    const res = await apiClient.get(`/admin/businesses/${id}`);
    return res.data;
  },

  /** One store's products for the admin, hidden ones included, newest first. */
  adminProducts: async (id: number, page = 0, size = 24): Promise<PagedProducts> => {
    const res = await apiClient.get(`/admin/businesses/${id}/products`, { params: { page, size } });
    return res.data;
  },

  /** One store's orders; status = ALL, OPEN or one order status. */
  adminOrders: async (id: number, page = 0, status = 'ALL', size = 20): Promise<PagedOrders> =>
    (await apiClient.get(`/admin/businesses/${id}/orders`, { params: { page, size, status } })).data,

  adminOrder: async (id: number, orderId: number): Promise<{ order: Order; items: OrderItem[] }> =>
    (await apiClient.get(`/admin/businesses/${id}/orders/${orderId}`)).data,

  adminPayments: async (id: number, page = 0, size = 20): Promise<PagedPayments> =>
    (await apiClient.get(`/admin/businesses/${id}/payments`, { params: { page, size } })).data,

  adminTransfers: async (id: number, show: 'awaiting' | 'decided' = 'awaiting'): Promise<TransferForSeller[]> =>
    (await apiClient.get(`/admin/businesses/${id}/transfers`, { params: { show } })).data,

  adminPlatformPayments: async (id: number): Promise<PlatformPaymentRow[]> =>
    (await apiClient.get(`/admin/businesses/${id}/platform-payments`)).data,

  adminEvents: async (id: number): Promise<MyEvent[]> =>
    (await apiClient.get(`/admin/businesses/${id}/events`)).data,

  adminTeam: async (id: number): Promise<AdminTeamPerson[]> =>
    (await apiClient.get(`/admin/businesses/${id}/team`)).data,
};

export interface AdminTeamPerson {
  userId: number;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  owner: boolean;
  since: string | null;
}

/** GET /admin/businesses/{id}. Bank account numbers come as their last four digits only. */
export interface AdminBusinessOverview {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  logo: string | null;
  themeColor: string | null;
  status: Business['status'];
  createdAt: string;
  owner: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    emailVerified: boolean;
    phoneVerified: boolean;
    identityVerified: boolean;
    joinedAt: string | null;
  } | null;
  setup: SetupStatus;
  readyToSell: boolean;
  products: { total: number; hidden: number; outOfStock: number; comingSoon: number };
  sales: {
    totalOrders: number;
    processingOrders: number;
    dispatchedOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalRevenue: number | null;
    lastOrderAt: string | null;
  };
  payments: {
    canTakeOrders: boolean;
    transferEnabled: boolean;
    transferBank: string | null;
    transferAccountLast4: string | null;
    transferAccountName: string | null;
    payoutAccount: boolean;
    payoutBank: string | null;
    payoutAccountLast4: string | null;
  };
  pickup: { addressLine: string | null; city: string | null; state: string | null; phone: string | null };
  domain: { hostname: string; status: string | null } | null;
  teamMembers: number;
  aiCredit: number | null;
}
