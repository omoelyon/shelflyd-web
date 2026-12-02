import apiClient from './client';

/** What the shopper sees after choosing to pay by bank transfer. */
export interface TransferView {
  reference: string;
  /** pending → awaiting_confirmation → paid | rejected */
  status: 'pending' | 'awaiting_confirmation' | 'paid' | 'rejected' | string;
  amount: number;
  storeName: string;
  storeSlug: string;
  bankName: string | null;
  accountNumber: string | null;
  accountName: string | null;
  note: string | null;
  receiptUrl: string | null;
  rejectionReason: string | null;
  orderId: number | null;
  orderType: 'PICKUP' | 'DELIVERY' | null;
  pickupLocationName: string | null;
  pickupLocationAddress: string | null;
}

/** A transfer as the seller sees it. */
export interface TransferForSeller {
  reference: string;
  status: string;
  amount: number;
  itemsAmount: number | null;
  deliveryFee: number | null;
  buyerName: string | null;
  buyerEmail: string | null;
  buyerPhone: string | null;
  receiptUrl: string | null;
  submittedAt: string | null;
  rejectionReason: string | null;
  orderId: number | null;
  orderType: 'PICKUP' | 'DELIVERY' | null;
  pickupLocationName: string | null;
  deliveryAddress: string | null;
  items: string[];
}

export interface BankTransferSettings {
  enabled: boolean;
  bankName: string | null;
  accountNumber: string | null;
  accountName: string | null;
  note: string | null;
}

export const transfersApi = {
  view: async (reference: string): Promise<TransferView> =>
    (await apiClient.get(`/payments/reference/${encodeURIComponent(reference)}/transfer`)).data,
  submitReceipt: async (reference: string, receiptUrl: string): Promise<TransferView> =>
    (await apiClient.post(`/payments/reference/${encodeURIComponent(reference)}/receipt`, { receiptUrl })).data,

  list: async (show: 'awaiting' | 'decided' = 'awaiting'): Promise<TransferForSeller[]> =>
    (await apiClient.get('/business/transfers', { params: { show } })).data,
  count: async (): Promise<number> => (await apiClient.get('/business/transfers/count')).data.awaiting,
  confirm: async (reference: string): Promise<{ orderId: number }> =>
    (await apiClient.post(`/business/transfers/${encodeURIComponent(reference)}/confirm`)).data,
  reject: async (reference: string, reason: string): Promise<void> => {
    await apiClient.post(`/business/transfers/${encodeURIComponent(reference)}/reject`, { reason });
  },

  settings: async (): Promise<BankTransferSettings> => (await apiClient.get('/business/bank-transfer')).data,
  saveSettings: async (s: BankTransferSettings): Promise<BankTransferSettings> =>
    (await apiClient.put('/business/bank-transfer', s)).data,
};
