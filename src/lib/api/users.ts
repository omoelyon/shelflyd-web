import apiClient from './client';
import type { SpringPage, User } from '@/types';

export const usersApi = {
  me: async (): Promise<User> => {
    const res = await apiClient.get('/users/profile');
    return res.data;
  },
};

/** One row of the staff user list. */
export interface AdminUserRow {
  id: number;
  firstName: string | null;
  lastName: string | null;
  email: string;
  phone: string | null;
  admin: boolean;
  /** ISO timestamp */
  createdAt: string | null;
  /** Blocked for now after too many wrong passwords (lifts by itself after 15 minutes). */
  signInLocked: boolean;
  /** ISO timestamp; set while staff have suspended the account. */
  suspendedAt: string | null;
  suspendedReason: string | null;
}

export const adminUsersApi = {
  /** Users newest first, a page at a time; `q` matches name, email or phone. */
  list: async (page = 0, size = 25, q = ''): Promise<SpringPage<AdminUserRow>> => {
    const res = await apiClient.get('/admin/users', { params: { page, size, ...(q.trim() ? { q: q.trim() } : {}) } });
    return res.data;
  },
  /** Lets someone locked out by wrong passwords sign in again straight away. */
  unlockSignIn: async (id: number): Promise<AdminUserRow> => (await apiClient.post(`/admin/users/${id}/unlock-sign-in`)).data,
  /** Stops them signing in and ends their sessions, until lifted. */
  suspend: async (id: number, reason: string): Promise<AdminUserRow> => (await apiClient.post(`/admin/users/${id}/suspend`, { reason })).data,
  unsuspend: async (id: number): Promise<AdminUserRow> => (await apiClient.post(`/admin/users/${id}/unsuspend`)).data,
};
