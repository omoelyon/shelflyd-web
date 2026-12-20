'use client';

import { useState } from 'react';
import { CharCount } from '@/components/ui/char-count';
import { PRODUCT_DESCRIPTION_MAX } from '@/lib/validations';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import ProductImagesField from '@/components/features/products/product-images-field';
import { productsApi } from '@/lib/api/products';
import { categoriesApi } from '@/lib/api/categories';
import { parseAmount } from '@/lib/bulk-products';
import { getApiError, cn } from '@/lib/utils';
import type { QuickProductRequest } from '@/types';
import type { WithCostPrice } from '@/types/inventory';

const UNITS = ['Piece', 'Kg', 'Bag', 'Carton', 'Litre', 'Pack', 'Dozen', 'Bunch'];

const blank = { name: '', price: '', unit: 'Piece', stock: '', cost: '', category: '', description: '' };

/**
 * Shelflyd staff adding one product to a store for its owner: the same details as the seller's "Add a product" form.
 * After saving, the form clears for the next one.
 */
export default function AdminProductForm({ businessId, storeName }: { businessId: number; storeName: string }) {
  const qc = useQueryClient();
  const [form, setForm] = useState(blank);
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof blank, string>>>({});
  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: categoriesApi.list, staleTime: 60_000 });

  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = useMutation({
    mutationFn: (data: WithCostPrice<QuickProductRequest>) => productsApi.adminForStore(businessId).createQuick(data),
    onSuccess: (product) => {
      toast.success(`${product.name} added to ${storeName}`);
      setForm({ ...blank, unit: form.unit, category: form.category });
      setImages([]);
      setErrors({});
      void qc.invalidateQueries({ queryKey: ['admin-products'] });
    },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t add the product.')),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    const price = parseAmount(form.price);
    const stock = parseAmount(form.stock);
    const cost = parseAmount(form.cost);
    if (!form.name.trim()) next.name = 'Add a product name';
    if (price === null) next.price = 'Add a price';
    else if (Number.isNaN(price) || price <= 0) next.price = 'Enter a price above 0';
    if (!form.unit.trim()) next.unit = 'Say how it’s sold, like Piece or Kg';
    if (stock !== null && (Number.isNaN(stock) || stock < 0)) next.stock = 'Enter 0 or more, or leave blank';
    if (cost !== null && (Number.isNaN(cost) || cost < 0)) next.cost = 'Enter 0 or more, or leave blank';
    if (form.description.length > PRODUCT_DESCRIPTION_MAX) next.description = 'Keep it to 1,000 characters or fewer';
    setErrors(next);
    if (Object.keys(next).length) return;
    save.mutate({
      name: form.name.trim(),
      price: price!,
      unitName: form.unit.trim(),
      stock: stock ?? undefined,
      costPrice: cost,
      category: form.category ? Number(form.category) : undefined,
      description: form.description.trim() || undefined,
      images: images.length ? images : undefined,
    });
  };

  const field = 'mt-1.5';
  const error = (k: keyof typeof blank) => errors[k] && <p className="mt-1 text-xs text-red-600">{errors[k]}</p>;

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 rounded-2xl bg-(--d-surface) p-5 shadow-card-md sm:p-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="space-y-4">
        <div>
          <Label htmlFor="ap-name">Product name</Label>
          <Input id="ap-name" className={field} value={form.name} onChange={set('name')} aria-invalid={!!errors.name} />
          {error('name')}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="ap-price">Price (₦)</Label>
            <Input id="ap-price" className={field} inputMode="decimal" value={form.price} onChange={set('price')} aria-invalid={!!errors.price} />
            {error('price')}
          </div>
          <div>
            <Label htmlFor="ap-unit">Sold per</Label>
            <Input id="ap-unit" className={field} list="ap-units" value={form.unit} onChange={set('unit')} aria-invalid={!!errors.unit} />
            <datalist id="ap-units">{UNITS.map((u) => <option key={u} value={u} />)}</datalist>
            {error('unit')}
          </div>
          <div>
            <Label htmlFor="ap-stock">In stock (optional)</Label>
            <Input id="ap-stock" className={field} inputMode="decimal" value={form.stock} onChange={set('stock')} placeholder="Blank if not counted" aria-invalid={!!errors.stock} />
            {error('stock')}
          </div>
          <div>
            <Label htmlFor="ap-cost">Cost price (optional)</Label>
            <Input id="ap-cost" className={field} inputMode="decimal" value={form.cost} onChange={set('cost')} placeholder="Only the store sees it" aria-invalid={!!errors.cost} />
            {error('cost')}
          </div>
        </div>
        <div>
          <Label htmlFor="ap-category">Category (optional)</Label>
          <select id="ap-category" value={form.category} onChange={set('category')}
            className="mt-1.5 h-9 w-full rounded-lg border border-(--d-line) bg-(--d-surface) px-2.5 text-sm text-(--d-ink)">
            <option value="">No category</option>
            {[...categories].sort((a, b) => a.name.localeCompare(b.name)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <Label htmlFor="ap-description">Description (optional)</Label>
          <Textarea id="ap-description" className={field} rows={3} value={form.description} onChange={set('description')} maxLength={PRODUCT_DESCRIPTION_MAX} />
          <CharCount value={form.description} max={PRODUCT_DESCRIPTION_MAX} />
          {error('description')}
        </div>
      </div>
      <div className="space-y-4">
        <div>
          <p className="text-sm font-medium text-(--d-ink)">Photos (optional)</p>
          <div className="mt-1.5"><ProductImagesField value={images} onChange={setImages} onBusyChange={setUploading} /></div>
        </div>
        <Button type="submit" className={cn('w-full')} disabled={save.isPending || uploading}>
          {save.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
          {uploading ? 'Waiting for photos…' : save.isPending ? 'Adding…' : `Add to ${storeName}`}
        </Button>
        <p className="text-xs text-(--d-faint)">It goes live in the store straight away, as if the owner had added it.</p>
      </div>
    </form>
  );
}
