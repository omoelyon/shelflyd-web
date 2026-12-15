import apiClient from './client';

/** A seller paying Shelflyd (website build, domain, AI credit) by bank transfer. */
export interface PlatformPaymentView {
  reference: string;
  purpose: 'SHOP_BUILD' | 'DOMAIN' | 'AI_CREDIT' | 'REFUND_REPAYMENT';
  description: string;
  amount: number;
  status: 'AWAITING_RECEIPT' | 'AWAITING_CONFIRMATION' | 'CONFIRMED' | 'REJECTED';
  bankName: string;
  accountNumber: string;
  accountName: string;
  receiptUrl: string | null;
  rejectionReason: string | null;
  /** Dashboard page to return to (e.g. /dashboard/shop-builder). */
  backTo: string;
}

export interface PlatformPaymentRow {
  reference: string;
  purpose: string;
  description: string;
  amount: number;
  status: string;
  businessId: number;
  businessName: string | null;
  ownerName: string | null;
  ownerEmail: string | null;
  receiptUrl: string | null;
  submittedAt: string | null;
  decidedAt: string | null;
  rejectionReason: string | null;
}

export const platformPaymentsApi = {
  view: async (reference: string): Promise<PlatformPaymentView> =>
    (await apiClient.get(`/business/platform-payments/${encodeURIComponent(reference)}`)).data,
  submitReceipt: async (reference: string, receiptUrl: string): Promise<PlatformPaymentView> =>
    (await apiClient.post(`/business/platform-payments/${encodeURIComponent(reference)}/receipt`, { receiptUrl })).data,

  adminList: async (show: 'awaiting' | 'unpaid' | 'decided'): Promise<PlatformPaymentRow[]> =>
    (await apiClient.get('/admin/platform-payments', { params: { show } })).data,
  adminCount: async (): Promise<number> => (await apiClient.get('/admin/platform-payments/count')).data.awaiting,
  confirm: async (reference: string): Promise<void> => {
    await apiClient.post(`/admin/platform-payments/${encodeURIComponent(reference)}/confirm`);
  },
  reject: async (reference: string, reason: string): Promise<void> => {
    await apiClient.post(`/admin/platform-payments/${encodeURIComponent(reference)}/reject`, { reason });
  },
};
