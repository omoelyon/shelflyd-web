import apiClient from './client';

export type ClientSource = 'LIST' | 'BOOKING' | 'ORDER';

export interface StoreClient {
  name: string | null;
  email: string | null;
  phone: string | null;
  sources: ClientSource[];
  orders: number;
  bookings: number;
  lastSeen: string | null;
}

export interface ClientList {
  total: number;
  onList: number;
  clients: StoreClient[];
}

/** "Join the list" on a store (public). */
export async function joinList(slug: string, body: { name?: string; email: string; phone?: string }): Promise<void> {
  await apiClient.post(`/storefront/${slug}/join`, body);
}

export const clientsApi = {
  list: async (q?: string): Promise<ClientList> => (await apiClient.get('/business/clients', { params: { q: q || undefined } })).data,
  /** The list as a CSV file (fetched with the owner's sign-in, then saved by the browser). */
  csv: async (): Promise<Blob> => (await apiClient.get('/business/clients.csv', { responseType: 'blob' })).data,
  removeFromList: async (email: string): Promise<void> => {
    await apiClient.delete('/business/clients/list', { params: { email } });
  },
};
