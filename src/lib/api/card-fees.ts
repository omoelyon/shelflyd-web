import apiClient from './client';

export type CardFeePayer = 'CUSTOMER' | 'BUSINESS';

/** One choice worked out for an example item: what the customer pays and what the store gets. */
export interface CardFeeExample {
  customerPays: number;
  storeGets: number;
  fee: number;
}

export interface CardFees {
  paidBy: CardFeePayer;
  examplePrice: number;
  customerPaysFees: CardFeeExample;
  storePaysFees: CardFeeExample;
}

export const cardFeesApi = {
  get: async (): Promise<CardFees> => (await apiClient.get('/business/settings/card-fees')).data,
  set: async (paidBy: CardFeePayer): Promise<CardFees> => (await apiClient.put('/business/settings/card-fees', { paidBy })).data,
};
