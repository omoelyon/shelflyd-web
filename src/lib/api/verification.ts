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
