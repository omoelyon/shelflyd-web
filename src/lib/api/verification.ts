import apiClient from './client';

export interface VerificationStatus {
  email: string;
  emailVerified: boolean;
  /** Masked, e.g. "•••••••4567". */
  phone: string | null;
  phoneVerified: boolean;
  /** False while SMS is switched off: phone verification is then not offered. */
  phoneAvailable: boolean;
}

export type VerifyChannel = 'email' | 'phone';

export const verificationApi = {
  status: async (): Promise<VerificationStatus> => (await apiClient.get('/users/verification')).data,
  send: async (channel: VerifyChannel): Promise<VerificationStatus> => (await apiClient.post(`/users/verification/${channel}/send`)).data,
  confirm: async (channel: VerifyChannel, code: string): Promise<VerificationStatus> =>
    (await apiClient.post(`/users/verification/${channel}/confirm`, { code })).data,
};

export type IdentityState = 'NONE' | 'VERIFIED' | 'REVIEW' | 'FAILED' | 'REJECTED';
export type IdType = 'BVN' | 'NIN';

export interface IdentityStatus {
  /** False until ID checks are switched on and Dojah is set up. */
  available: boolean;
  state: IdentityState;
  idType: IdType | null;
  last4: string | null;
  /** Why the last check failed or is being reviewed, in words for the seller. */
  reason: string | null;
  triesLeft: number;
}

export interface IdentityCheckRequest {
  idType: IdType;
  number: string;
  /** The selfie as a data: URL (JPEG). */
  selfie: string;
  consent: boolean;
}

export const identityApi = {
  status: async (): Promise<IdentityStatus> => (await apiClient.get('/users/verification/identity')).data,
  check: async (body: IdentityCheckRequest): Promise<IdentityStatus> =>
    (await apiClient.post('/users/verification/identity', body, { timeout: 60_000 })).data,
};

export interface AdminIdentityCheck {
  id: number;
  userId: number;
  accountName: string | null;
  email: string | null;
  storeName: string | null;
  idType: IdType;
  last4: string;
  nameOnRecord: string | null;
  nameScore: number | null;
  faceConfidence: number | null;
  liveness: number | null;
  status: 'VERIFIED' | 'REVIEW' | 'FAILED' | 'REJECTED';
  reason: string | null;
  sandbox: boolean;
  createdAt: string;
  decidedAt: string | null;
}

export const adminIdentityApi = {
  list: async (show: 'review' | 'all'): Promise<AdminIdentityCheck[]> => (await apiClient.get('/admin/identity-checks', { params: { show } })).data,
  count: async (): Promise<number> => (await apiClient.get('/admin/identity-checks/count')).data.review,
  approve: async (id: number) => (await apiClient.post(`/admin/identity-checks/${id}/approve`)).data,
  reject: async (id: number, reason?: string) => (await apiClient.post(`/admin/identity-checks/${id}/reject`, { reason })).data,
};
