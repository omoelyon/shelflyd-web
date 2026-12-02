'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Clock, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { pickupApi, type PickupLocation, type SavePickupLocation } from '@/lib/api/pickup';
import PageHeader from '@/components/ui/page-header';
import EmptyState from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getApiError } from '@/lib/utils';

const EMPTY: SavePickupLocation = { name: '', address: '', hours: '', note: '' };

/** Places shoppers can collect orders from. With any set up, shoppers choose one at checkout. */
export default function PickupStationsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['pickup-locations-mine'], queryFn: pickupApi.mine });
  const [editing, setEditing] = useState<PickupLocation | 'new' | null>(null);
  const [form, setForm] = useState<SavePickupLocation>(EMPTY);

  const open = (l: PickupLocation | 'new') => {
    setEditing(l);
    setForm(l === 'new' ? EMPTY : { name: l.name, address: l.address, hours: l.hours ?? '', note: l.note ?? '' });
  };
  const done = () => {
    qc.invalidateQueries({ queryKey: ['pickup-locations-mine'] });
    setEditing(null);
  };
  const save = useMutation({
    mutationFn: () => (editing === 'new' || !editing ? pickupApi.create(form) : pickupApi.update(editing.id, form)),
    onSuccess: () => {
      toast.success('Pickup station saved');
      done();
    },
    onError: (e) => toast.error(getApiError(e, 'Could not save the pickup station.')),
  });
  const remove = useMutation({
    mutationFn: (id: number) => pickupApi.remove(id),
    onSuccess: () => {
      toast.success('Pickup station removed');
      done();
    },
    onError: (e) => toast.error(getApiError(e, 'Could not remove it.')),
  });
  const set = (k: keyof SavePickupLocation) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Pickup stations" subtitle="Where shoppers can collect their orders. With one or more here, shoppers choose a station at checkout."
        action={<Button onClick={() => open('new')}><Plus className="mr-1.5 h-4 w-4" /> Add station</Button>} />

      {isLoading ? (
        <Skeleton className="h-40 rounded-2xl" />
      ) : !data?.length ? (
        <EmptyState icon={MapPin} title="No pickup stations yet"
          subtitle="Pickup orders use your store's pickup address. Add stations (your shop, an event centre, a partner's office) to let shoppers choose."
          action={{ label: 'Add your first station', onClick: () => open('new') }} />
      ) : (
        <ul className="space-y-3">
          {data.map((l) => (
            <li key={l.id} className="flex items-start gap-3 rounded-2xl bg-(--d-surface) p-4 shadow-card-md">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-(--d-strong) text-white"><MapPin className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold text-(--d-ink)">{l.name}</p>
                <p className="text-(--d-muted)">{l.address}</p>
                {l.hours && <p className="mt-1 flex items-center gap-1 text-xs text-(--d-muted)"><Clock className="h-3.5 w-3.5" /> {l.hours}</p>}
                {l.note && <p className="mt-1 text-xs text-(--d-muted)">{l.note}</p>}
              </div>
              <Button variant="ghost" size="icon" aria-label={`Edit ${l.name}`} onClick={() => open(l)}><Pencil className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" aria-label={`Remove ${l.name}`} disabled={remove.isPending}
                onClick={() => window.confirm(`Remove ${l.name}? Orders already placed keep it.`) && remove.mutate(l.id)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing === 'new' ? 'Add pickup station' : 'Edit pickup station'}</DialogTitle></DialogHeader>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
            <div className="space-y-1.5"><Label htmlFor="pn">Name</Label>
              <Input id="pn" value={form.name} onChange={set('name')} placeholder="e.g. Charity Pavilion" maxLength={80} required /></div>
            <div className="space-y-1.5"><Label htmlFor="pa">Address</Label>
              <Input id="pa" value={form.address} onChange={set('address')} placeholder="Street, area, city" maxLength={255} required /></div>
            <div className="space-y-1.5"><Label htmlFor="ph">Collection hours (optional)</Label>
              <Input id="ph" value={form.hours ?? ''} onChange={set('hours')} placeholder="e.g. Sat 10:00 AM – 2:00 PM" maxLength={120} /></div>
            <div className="space-y-1.5"><Label htmlFor="pnote">Note (optional)</Label>
              <Input id="pnote" value={form.note ?? ''} onChange={set('note')} placeholder="e.g. Ask for Tolu at the gate" maxLength={255} /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
