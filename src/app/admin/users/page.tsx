'use client';

import { useEffect, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { adminUsersApi, type AdminUserRow } from '@/lib/api/users';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getApiError } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import PageHeader from '@/components/ui/page-header';
import EmptyState from '@/components/ui/empty-state';
import PaginationControls from '@/components/ui/pagination-controls';
import { Input } from '@/components/ui/input';
import { Search, Users, UserCircle, LockOpen, Ban, RotateCcw } from 'lucide-react';
import { format } from 'date-fns';

const PAGE_SIZE = 25;

export default function AdminUsersPage() {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');

  // Search once typing pauses, from the first page.
  useEffect(() => {
    const t = window.setTimeout(() => {
      setQuery(search.trim());
      setPage(0);
    }, 300);
    return () => window.clearTimeout(t);
  }, [search]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['admin-users', page, query],
    queryFn: () => adminUsersApi.list(page, PAGE_SIZE, query),
    placeholderData: keepPreviousData,
  });
  const users = data?.content ?? [];
  const total = data?.totalElements ?? 0;

  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin-users'] });
  const [suspending, setSuspending] = useState<AdminUserRow | null>(null);
  const [reason, setReason] = useState('');
  const nameOf = (u: AdminUserRow) => [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email;

  const unlock = useMutation({
    mutationFn: (u: AdminUserRow) => adminUsersApi.unlockSignIn(u.id),
    onSuccess: (u) => { toast.success(`${nameOf(u)} can sign in again.`); refresh(); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t unlock sign-in.')),
  });
  const suspend = useMutation({
    mutationFn: () => adminUsersApi.suspend(suspending!.id, reason.trim()),
    onSuccess: (u) => { toast.success(`${nameOf(u)} is suspended.`); setSuspending(null); setReason(''); refresh(); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t suspend this account.')),
  });
  const unsuspend = useMutation({
    mutationFn: (u: AdminUserRow) => adminUsersApi.unsuspend(u.id),
    onSuccess: (u) => { toast.success(`${nameOf(u)} can sign in again.`); refresh(); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t lift the suspension.')),
  });

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Users"
        subtitle={data ? `${total.toLocaleString('en-NG')} ${query ? 'matching' : 'registered'} ${total === 1 ? 'user' : 'users'}` : 'Registered users'}
      />

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--d-faint)" aria-hidden="true" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email or phone"
          className="pl-9"
          aria-label="Search users"
        />
      </div>

      <div className={'bg-(--d-surface) rounded-2xl shadow-card-md overflow-hidden transition-opacity ' + (isFetching && !isLoading ? 'opacity-70' : '')}>
        {/* Table header */}
        <div className="hidden sm:flex gap-4 px-5 py-3 border-b border-(--d-line)">
          <p className="flex-1 text-[10px] font-bold text-(--d-muted) uppercase tracking-[0.1em]">User</p>
          <p className="flex-1 text-[10px] font-bold text-(--d-muted) uppercase tracking-[0.1em]">Email</p>
          <p className="w-24 text-[10px] font-bold text-(--d-muted) uppercase tracking-[0.1em]">Joined</p>
          <p className="w-40 text-right text-[10px] font-bold text-(--d-muted) uppercase tracking-[0.1em]">Account</p>
        </div>

        {isLoading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-14 rounded-xl" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <EmptyState
            icon={Users}
            title={query ? 'No users match' : 'No users found'}
            subtitle={query ? 'Try a different name, email or phone number.' : 'Registered users will appear here.'}
          />
        ) : (
          <div className="divide-y divide-(--d-line)">
            {users.map((user) => {
              const initials = `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase();
              return (
                <div key={user.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-(--d-surface-2) transition-colors">
                  {/* Avatar */}
                  <div className="h-9 w-9 rounded-full bg-(--d-strong) text-white text-xs font-semibold flex items-center justify-center shrink-0">
                    {initials || <UserCircle className="h-4 w-4" />}
                  </div>

                  {/* Name */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-(--d-ink) truncate">
                      {user.firstName} {user.lastName}
                      {user.admin && <span className="ml-2 rounded bg-(--d-accent-soft) px-1.5 py-0.5 text-[10px] font-semibold text-(--d-accent)">Staff</span>}
                      {user.suspendedAt && <span className="ml-2 rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">Suspended</span>}
                      {user.signInLocked && <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">Sign-in locked</span>}
                    </p>
                    <p className="text-xs text-(--d-muted) truncate sm:hidden">{user.email}</p>
                    {user.suspendedAt && user.suspendedReason && (
                      <p className="text-xs text-red-700/80 truncate" title={user.suspendedReason}>
                        Suspended {format(new Date(user.suspendedAt), 'dd MMM yyyy')}: {user.suspendedReason}
                      </p>
                    )}
                  </div>

                  {/* Email (desktop) */}
                  <p className="hidden sm:block text-sm text-(--d-muted) flex-1 min-w-0 truncate">{user.email}</p>

                  {/* Joined date */}
                  <p className="text-xs text-(--d-faint) shrink-0 sm:w-24">{user.createdAt ? format(new Date(user.createdAt), 'dd MMM yyyy') : '—'}</p>

                  {/* Account actions */}
                  <div className="flex shrink-0 flex-wrap justify-end gap-1.5 sm:w-40">
                    {user.signInLocked && (
                      <Button type="button" size="sm" variant="outline" disabled={unlock.isPending} onClick={() => unlock.mutate(user)}>
                        <LockOpen className="h-3.5 w-3.5" aria-hidden="true" /> Unlock
                      </Button>
                    )}
                    {user.suspendedAt ? (
                      <Button type="button" size="sm" variant="outline" disabled={unsuspend.isPending} onClick={() => unsuspend.mutate(user)}>
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Lift suspension
                      </Button>
                    ) : !user.admin && (
                      <Button type="button" size="sm" variant="ghost" className="text-red-700 hover:bg-red-50 hover:text-red-800"
                        onClick={() => { setSuspending(user); setReason(''); }}>
                        <Ban className="h-3.5 w-3.5" aria-hidden="true" /> Suspend
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={!!suspending} onOpenChange={(o) => { if (!o) setSuspending(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Suspend {suspending ? nameOf(suspending) : ''}?</DialogTitle>
            <DialogDescription>
              They won’t be able to sign in, and they’re signed out everywhere within a minute. Their stores stay open: suspend
              a store separately from its business page. You can lift this at any time.
            </DialogDescription>
          </DialogHeader>
          <label htmlFor="suspend-reason" className="text-sm font-medium text-(--d-ink)">Why (staff only)</label>
          <Textarea id="suspend-reason" rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Reported for fraud; ID didn't match" />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setSuspending(null)}>Cancel</Button>
            <Button type="button" variant="destructive" disabled={!reason.trim() || suspend.isPending} onClick={() => suspend.mutate()}>
              {suspend.isPending ? 'Suspending…' : 'Suspend account'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {(data?.totalPages ?? 0) > 1 && (
        <PaginationControls
          page={page}
          totalPages={data?.totalPages ?? 1}
          isFirst={page === 0}
          isLast={page + 1 >= (data?.totalPages ?? 1)}
          onPrev={() => setPage((p) => p - 1)}
          onNext={() => setPage((p) => p + 1)}
        />
      )}
    </div>
  );
}
