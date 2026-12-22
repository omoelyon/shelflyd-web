import apiClient from './client';

export type FeatureKey =
  | 'SHOPPER_ASSISTANT'
  | 'SELLER_ASSISTANT'
  | 'SHOP_BUILDER'
  | 'CUSTOM_DOMAINS'
  | 'DOMAIN_PURCHASE'
  | 'COURIER_DELIVERY'
  | 'BUILD_A_SET'
  | 'PROMO_POPUP'
  | 'SERVICE_BOOKINGS'
  | 'CUSTOM_ORDERS'
  | 'BANK_TRANSFER'
  | 'ONLINE_PAYMENTS'
  | 'PAYSTACK'
  | 'FLUTTERWAVE'
  | 'STRIPE'
  | 'PLATFORM_TRANSFER'
  | 'SUBSCRIPTION_BILLING'
  | 'SUBSCRIPTION_ENFORCEMENT'
  | 'REQUIRE_SELLER_VERIFICATION'
  | 'IDENTITY_CHECKS'
  | 'REQUIRE_SELLER_ID'
  | 'REQUIRE_PAYOUT_ACCOUNT'
  | 'SELLER_SIGNUPS'
  | 'SETUP_REMINDERS';

export type FeatureMap = Partial<Record<FeatureKey, boolean>>;

export interface SiteNotice {
  enabled: boolean;
  message: string;
  tone: 'info' | 'warning' | 'success';
}

export interface AdminFeatureOverride {
  businessId: number;
  businessName: string;
  slug: string | null;
  enabled: boolean;
  note: string | null;
  changedBy: string | null;
  changedAt: string | null;
}

export interface AdminFeature {
  key: FeatureKey;
  group: 'ai' | 'domains' | 'commerce' | 'payments' | 'rules' | 'platform';
  label: string;
  description: string;
  storeLevel: boolean;
  enabled: boolean;
  defaultValue: boolean;
  changed: boolean;
  /** What is missing for it to work on this server (it can't be switched on until then), or null. */
  setupProblem: string | null;
  changedBy: string | null;
  changedAt: string | null;
  overrides: AdminFeatureOverride[];
}

export interface AdminFeatureChange {
  feature: string;
  label: string;
  businessId: number | null;
  businessName: string | null;
  action: 'on' | 'off' | 'default';
  note: string | null;
  changedBy: string | null;
  at: string | null;
}

export interface AdminFeaturesOverview {
  features: AdminFeature[];
  notice: SiteNotice;
  history: AdminFeatureChange[];
}

/** Feature switches: what's on for the platform, for the signed-in seller's store, and the admin controls. */
export const featuresApi = {
  platform: async (): Promise<{ features: FeatureMap; notice: SiteNotice }> => (await apiClient.get('/features')).data,
  mine: async (): Promise<FeatureMap> => (await apiClient.get('/business/features')).data,
  admin: async (): Promise<AdminFeaturesOverview> => (await apiClient.get('/admin/features')).data,
  set: async (key: FeatureKey, enabled: boolean): Promise<AdminFeaturesOverview> => (await apiClient.put(`/admin/features/${key}`, { enabled })).data,
  setOverride: async (key: FeatureKey, businessId: number, enabled: boolean, note: string): Promise<AdminFeaturesOverview> =>
    (await apiClient.put(`/admin/features/${key}/overrides`, { businessId, enabled, note })).data,
  removeOverride: async (key: FeatureKey, businessId: number): Promise<AdminFeaturesOverview> =>
    (await apiClient.delete(`/admin/features/${key}/overrides/${businessId}`)).data,
  setNotice: async (notice: SiteNotice): Promise<AdminFeaturesOverview> => (await apiClient.put('/admin/features/notice', notice)).data,
};
