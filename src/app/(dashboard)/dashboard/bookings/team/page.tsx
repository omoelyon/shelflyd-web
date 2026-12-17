'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { sellerBookingsApi, type Hours, type StaffView } from '@/lib/api/bookings';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getApiError } from '@/lib/utils';
import HoursEditor, { defaultHours } from '@/components/features/bookings/hours-editor';

/**
 * The people who do the services. Each has their own calendar, so two artists can be booked at the same time; a
 * service's option names who does it. A one-person business can skip this: services then use the store's calendar.
 */
export default function BookingTeamPage() {
  const qc = useQueryClient();
  const { data: staff = [], isLoading } = useQuery({ queryKey: ['booking-staff'], queryFn: sellerBookingsApi.staff });
  const [editing, setEditing] = useState<StaffView | 'new' | null>(null);
  const remove = useMutation({
    mutationFn: (id: number) => sellerBookingsApi.removeStaff(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['booking-staff'] }); toast.success('Removed.'); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t remove them.')),
  });

  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-md text-sm text-(--d-muted)">
          Add the people customers can book. Each gets their own calendar. Working alone? You can skip this.
        </p>
        <button type="button" onClick={() => setEditing('new')}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-(--d-strong) px-4 text-sm font-semibold text-white">
          <Plus className="h-4 w-4" /> Add a team member
        </button>
      </div>
      {isLoading ? <Skeleton className="h-40 rounded-2xl" /> : staff.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-(--d-line) p-8 text-center text-sm text-(--d-muted)">
          No team members yet. Bookings go on your store&apos;s own calendar.
        </div>
      ) : (
        <ul className="divide-y divide-(--d-line) overflow-hidden rounded-2xl bg-(--d-surface) shadow-card-md">
          {staff.map((m) => (
            <li key={m.id} className="flex items-center gap-3 px-4 py-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--d-accent-soft) font-semibold text-(--d-accent)">
                {m.name.trim().charAt(0).toUpperCase() || <UserRound className="h-4 w-4" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-(--d-ink)">{m.name}</span>
                <span className="block text-sm text-(--d-muted)">{[m.role, m.hours ? 'Own hours' : 'Store hours'].filter(Boolean).join(' · ')}</span>
              </span>
              <button type="button" onClick={() => setEditing(m)} aria-label={`Edit ${m.name}`} className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-(--d-surface-2)">
                <Pencil className="h-4 w-4 text-(--d-muted)" />
              </button>
              <button type="button" aria-label={`Remove ${m.name}`} className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-red-50"
                onClick={() => { if (window.confirm(`Remove ${m.name}? Their upcoming bookings stay; services they did move to the store's calendar.`)) remove.mutate(m.id); }}>
                <Trash2 className="h-4 w-4 text-red-700" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {editing && <StaffDialog member={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function StaffDialog({ member, onClose }: { member: StaffView | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(member?.name ?? '');
  const [role, setRole] = useState(member?.role ?? '');
  const [bio, setBio] = useState(member?.bio ?? '');
  const [ownHours, setOwnHours] = useState(!!member?.hours);
  const [hours, setHours] = useState<Hours>(member?.hours ?? defaultHours());
  const save = useMutation({
    mutationFn: () => {
      const body = { name: name.trim(), role: role.trim() || undefined, bio: bio.trim() || undefined, hours: ownHours ? hours : null };
      return member ? sellerBookingsApi.updateStaff(member.id, body) : sellerBookingsApi.addStaff(body);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['booking-staff'] }); toast.success('Saved.'); onClose(); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t save that.')),
  });
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{member ? `Edit ${member.name}` : 'Add a team member'}</DialogTitle>
          <DialogDescription>Customers see their name and role when they choose who to book.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Text label="Name" value={name} onChange={setName} placeholder="Biola" />
          <Text label="Role (optional)" value={role} onChange={setRole} placeholder="Head artist" />
          <Text label="A line about them (optional)" value={bio} onChange={setBio} placeholder="Ten years of bridal glam" />
          <label className="flex items-center gap-3 text-sm font-medium text-(--d-ink)">
            <Switch checked={ownHours} onCheckedChange={setOwnHours} /> Different hours from the store
          </label>
          {ownHours && <HoursEditor value={hours} onChange={setHours} />}
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="h-11 rounded-xl px-4 text-sm font-semibold text-(--d-muted)">Cancel</button>
          <button type="button" disabled={!name.trim() || save.isPending} onClick={() => save.mutate()}
            className="h-11 rounded-xl bg-(--d-strong) px-5 text-sm font-semibold text-white disabled:opacity-50">
            {save.isPending ? 'Saving…' : 'Save'}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Text({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-medium text-(--d-ink)">{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={80}
        className="h-11 w-full rounded-xl border border-(--d-line) bg-(--d-surface) px-3 text-sm text-(--d-ink)" />
    </label>
  );
}
