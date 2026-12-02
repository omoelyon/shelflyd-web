import apiClient from './client';

export interface PickupLocation {
  id: number;
  name: string;
  address: string;
  hours: string | null;
  note: string | null;
}

export type SavePickupLocation = Omit<PickupLocation, 'id'>;

export const pickupApi = {
  forStore: async (slug: string): Promise<PickupLocation[]> =>
    (await apiClient.get(`/storefront/${encodeURIComponent(slug)}/pickup-locations`)).data,
  forBusiness: async (businessId: number): Promise<PickupLocation[]> =>
    (await apiClient.get(`/businesses/${businessId}/pickup-locations`)).data,
  mine: async (): Promise<PickupLocation[]> => (await apiClient.get('/business/pickup-locations')).data,
  create: async (body: SavePickupLocation): Promise<PickupLocation> => (await apiClient.post('/business/pickup-locations', body)).data,
  update: async (id: number, body: SavePickupLocation): Promise<PickupLocation> =>
    (await apiClient.put(`/business/pickup-locations/${id}`, body)).data,
  remove: async (id: number): Promise<void> => {
    await apiClient.delete(`/business/pickup-locations/${id}`);
  },
};
