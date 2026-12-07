import apiClient from './client';
import { currentEvent } from '@/lib/event-context';
import type { CartGroupRequest, CartResponse, CartUpdateRequest, CheckoutRequest, CheckoutResponse, DeliveryAddress, DeliveryQuoteResponse } from '@/types';

export const cartApi = {
  getDeliveryQuotes: async (cartId: number, dropoffAddress: DeliveryAddress): Promise<DeliveryQuoteResponse> => {
    const res = await apiClient.post(`/carts/${cartId}/delivery-quotes`, dropoffAddress);
    return res.data;
  },

  getAll: async (): Promise<CartResponse[]> => {
    const res = await apiClient.get('/carts');
    return res.data;
  },

  getByBusiness: async (businessId: number): Promise<CartResponse> => {
    const res = await apiClient.get(`/carts/business/${businessId}`);
    return res.data;
  },

  /** Items added while browsing an event's market count as sales at that event (the server checks the store takes part). */
  add: async (data: CartUpdateRequest): Promise<CartResponse> => {
    const res = await apiClient.put('/carts/add', { eventSlug: currentEvent(), ...data });
    return res.data;
  },

  remove: async (data: CartUpdateRequest): Promise<CartResponse> => {
    const res = await apiClient.put('/carts/remove', data);
    return res.data;
  },

  removeProduct: async (productId: number, unitId: number): Promise<CartResponse> => {
    const res = await apiClient.put(`/carts/product/${productId}/unit/${unitId}/remove`);
    return res.data;
  },

  createGroup: async (data: CartGroupRequest): Promise<CartResponse> => {
    const res = await apiClient.post('/carts/groups', data);
    return res.data;
  },

  updateGroup: async (groupId: number, data: CartGroupRequest): Promise<CartResponse> => {
    const res = await apiClient.put(`/carts/groups/${groupId}`, data);
    return res.data;
  },

  /** `ungroup` keeps the items as ordinary cart lines; `remove` takes them out of the cart. */
  deleteGroup: async (groupId: number, mode: 'ungroup' | 'remove'): Promise<CartResponse> => {
    const res = await apiClient.delete(`/carts/groups/${groupId}`, { params: { mode } });
    return res.data;
  },

  checkout: async (data: CheckoutRequest): Promise<CheckoutResponse> => {
    const res = await apiClient.post('/carts/checkout', data);
    return res.data;
  },
};
