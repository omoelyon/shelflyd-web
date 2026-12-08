import apiClient from './client';
import type { StorefrontDesign } from '@/lib/storefront/design';

export type ShopBuildTier = 'STARTER' | 'PRO';
export type ShopBuildStatus = 'AWAITING_PAYMENT' | 'PAYMENT_FAILED' | 'PAID' | 'BUILDING' | 'READY' | 'FAILED' | 'PUBLISHED';

export interface ShopBuildTierOffer {
  tier: ShopBuildTier;
  name: string;
  price: number;
  maxProducts: number;
  revisions: number;
  includes: string[];
}

export interface ShopBuild {
  uuid: string;
  reference: string;
  tier: ShopBuildTier;
  amount: number;
  status: ShopBuildStatus;
  templateId: string | null;
  progress: string | null;
  summary: string | null;
  error: string | null;
  productCount: number;
  maxProducts: number;
  revisionsUsed: number;
  revisionsAllowed: number;
  revisions: string[];
  createdAt: string | null;
  paidAt: string | null;
  builtAt: string | null;
  publishedAt: string | null;
}

export interface ShopBuilderOverview {
  available: boolean;
  tiers: ShopBuildTierOffer[];
  current: ShopBuild | null;
}

export interface ShopBuildBrief {
  tier: ShopBuildTier;
  templateId: string;
  /** The chosen template, built in the seller's colour (the AI fills its words and photos). */
  baseDesign: StorefrontDesign;
  about: string;
  priceList: string;
  menuPhotos: string[];
  photos: string[];
  links: string;
  hours: string;
  delivery: string;
  notes: string;
}

export interface AdminShopBuildRow {
  uuid: string;
  businessId: number;
  businessName: string;
  tier: ShopBuildTier;
  amount: number;
  status: ShopBuildStatus;
  productCount: number;
  revisionsUsed: number;
  revisionsAllowed: number;
  createdAt: string | null;
  paidAt: string | null;
  builtAt: string | null;
  publishedAt: string | null;
  error: string | null;
}

/** Whole naira. */
export interface ShopBuildPrices {
  shopBuilderStarter: number;
  shopBuilderPro: number;
}

/** What sellers pay now, the server defaults (used when nothing is saved), and who last changed them. */
export interface ShopBuildPricesView {
  prices: ShopBuildPrices;
  defaults: ShopBuildPrices;
  updatedBy: string | null;
  changedAt: string | null;
}

/** "Build my shop with AI": order with a brief, pay, watch it build, review, ask for changes, publish. */
export const shopBuilderApi = {
  overview: async (): Promise<ShopBuilderOverview> => (await apiClient.get('/business/shop-builder')).data,
  start: async (brief: ShopBuildBrief): Promise<{ url: string; reference: string }> => (await apiClient.post('/business/shop-builder', brief)).data,
  verify: async (reference: string): Promise<ShopBuild> =>
    (await apiClient.post(`/business/shop-builder/payments/${encodeURIComponent(reference)}/verify`)).data,
  retry: async (uuid: string): Promise<ShopBuild> => (await apiClient.post(`/business/shop-builder/${uuid}/retry`)).data,
  revise: async (uuid: string, request: string): Promise<ShopBuild> => (await apiClient.post(`/business/shop-builder/${uuid}/revise`, { request })).data,
  publish: async (uuid: string): Promise<ShopBuild> => (await apiClient.post(`/business/shop-builder/${uuid}/publish`)).data,
  adminList: async (): Promise<AdminShopBuildRow[]> => (await apiClient.get('/admin/shop-builds')).data,
  adminPrices: async (): Promise<ShopBuildPricesView> => (await apiClient.get('/admin/shop-builds/prices')).data,
  setAdminPrices: async (prices: ShopBuildPrices): Promise<ShopBuildPricesView> => (await apiClient.put('/admin/shop-builds/prices', prices)).data,
};
