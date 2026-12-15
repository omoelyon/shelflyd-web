import apiClient from './client';

/** One refund a store owes Shelflyd back (its share of a card payment that was refunded after being paid out). */
export interface RefundDebt {
  id: number;
  orderId: number | null;
  amount: number;
  recovered: number;
  remaining: number;
  status: 'OPEN' | 'RECOVERED' | 'WAIVED';
  reason: string | null;
  createdAt: string;
  dueAt: string;
  settledAt: string | null;
  waiveNote: string | null;
}

export interface RefundRepayment {
  debtId: number;
  amount: number;
  source: 'SALE' | 'TRANSFER';
  reference: string | null;
  at: string;
}

/** What a store owes from refunds: kept back from its card sales, or paid by transfer once overdue. */
export interface RefundRepaymentSummary {
  owed: number;
  overdue: number;
  nextDue: string | null;
  /** The open "pay Shelflyd by transfer" request, once the balance is overdue. */
  payReference: string | null;
  payStatus: string | null;
  debts: RefundDebt[];
  recoveries: RefundRepayment[];
}

export const refundRepaymentsApi = {
  mine: async (): Promise<RefundRepaymentSummary> => (await apiClient.get('/business/refund-repayments')).data,
  adminForStore: async (businessId: number): Promise<RefundRepaymentSummary> =>
    (await apiClient.get(`/admin/businesses/${businessId}/refund-debts`)).data,
  adminWaive: async (businessId: number, debtId: number, note: string): Promise<RefundDebt> =>
    (await apiClient.post(`/admin/businesses/${businessId}/refund-debts/${debtId}/waive`, { note })).data,
};
