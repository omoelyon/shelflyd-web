'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { businessesApi } from '@/lib/api/businesses';
import { productsApi } from '@/lib/api/products';
import { pricingApi } from '@/lib/api/pricing';
import { inventoryApi } from '@/lib/api/inventory';
import { categoriesApi } from '@/lib/api/categories';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useForm, useWatch, Controller } from 'react-hook-form';
import { CharCount } from '@/components/ui/char-count';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  createProductSchema,
  PRODUCT_DESCRIPTION_MAX,
  addPriceSchema,
  type CreateProductFormValues,
  type AddPriceFormValues,
} from '@/lib/validations';
import PageHeader from '@/components/ui/page-header';
import EmptyState from '@/components/ui/empty-state';
import StatusBadge from '@/components/ui/status-badge';
import PaginationControls from '@/components/ui/pagination-controls';
import { toast } from 'sonner';
import { cn, getApiError, formatStatus } from '@/lib/utils';
import { Plus, Package, Boxes, Tag, Trash2, Pencil, ArrowLeftRight, AlertCircle, Eye, EyeOff, MoreHorizontal, FileSpreadsheet } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import Image from 'next/image';
import { canOptimizeImage } from '@/lib/image';
import ProductImagesField from '@/components/features/products/product-images-field';
import { productImages } from '@/lib/product-images';
import type { Product, PriceDetail, UpdateProductRequest } from '@/types';
import { cleanAmountText, formatNaira, marginOf, parseAmount } from '@/components/features/inventory/format';
import { useMyAccess } from '@/hooks/use-my-access';
import { costPriceOf, type WithCostPrice } from '@/types/inventory';

export default function DashboardProductsPage() {
  const router = useRouter();
  // Buttons follow the person's role: editing products needs "Add and edit products", stock needs "Change stock".
  const { access, can } = useMyAccess();
  const canEdit = !access || can('PRODUCTS_MANAGE');
  const canStock = !access || can('INVENTORY_MANAGE');
  const [page, setPage] = useState(0);

  // Edit dialog
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  // The photos are managed outside the form: they are only sent when the seller actually changed them,
  // so editing the name or price can never wipe a product's photos by accident.
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editPhotosTouched, setEditPhotosTouched] = useState(false);
  const [editImageUploading, setEditImageUploading] = useState(false);
  // Whether the product is hidden from shoppers; sent only when the seller changed it.
  const [editHidden, setEditHidden] = useState(false);
  // What the product costs the seller per base unit (seller-only); sent only when the seller touched it. Blank clears it.
  const [editCostText, setEditCostText] = useState('');
  const [editCostTouched, setEditCostTouched] = useState(false);

  // Delete dialog
  const [deleteProduct, setDeleteProduct] = useState<Product | null>(null);

  // Inventory / pricing dialogs
  const [inventoryProduct, setInventoryProduct] = useState<Product | null>(null);
  const [inventoryQty, setInventoryQty] = useState('');
  const [pricingProduct, setPricingProduct] = useState<Product | null>(null);
  const [conversionDirection, setConversionDirection] = useState<'new-per-base' | 'base-per-new'>('new-per-base');

  // New-category dialog — usable from either the create or edit product form
  const [categoryDialogTarget, setCategoryDialogTarget] = useState<'edit' | null>(null);
  const [newCategoryName, setNewCategoryName] = useState('');

  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['business-products', page],
    queryFn: () => businessesApi.getProducts(page, 15),
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
  });

  // No stock record (a 404) means the product isn't tracked: it can be ordered in any quantity.
  const { data: inventory, isLoading: inventoryLoading } = useQuery({
    queryKey: ['inventory', inventoryProduct?.id],
    queryFn: () => inventoryApi.get(inventoryProduct!.id),
    enabled: !!inventoryProduct,
    retry: false,
  });

  const inventoryBaseUnit =
    inventoryProduct?.prices.find((p) => p.isBaseUnit) ?? inventoryProduct?.prices[0];

  // ── Edit form ────────────────────────────────────────────────────────────────

  const {
    register: registerEdit,
    handleSubmit: handleSubmitEdit,
    control: controlEdit,
    reset: resetEdit,
    setValue: setEditValue,
    formState: { errors: editErrors },
  } = useForm<CreateProductFormValues>({
    resolver: zodResolver(createProductSchema),
  });

  // The edited product's stock, to warn when the status says "in stock" but nothing is left to sell.
  const editStatus = useWatch({ control: controlEdit, name: 'status' });
  const editDescription = useWatch({ control: controlEdit, name: 'description' });
  const { data: editInventory } = useQuery({
    queryKey: ['inventory', editProduct?.id],
    queryFn: () => inventoryApi.get(editProduct!.id),
    enabled: !!editProduct,
    retry: false,
  });
  const [editStockQty, setEditStockQty] = useState('');
  const stockBlocksSale =
    !!editInventory && Number(editInventory.quantity) <= 0 && (editStatus === 'IN_STOCK' || editStatus === 'LOW_STOCK');

  // ── Price form ───────────────────────────────────────────────────────────────

  const {
    register: registerPrice,
    handleSubmit: handleSubmitPrice,
    control: controlPrice,
    reset: resetPrice,
    watch: watchPrice,
    formState: { errors: priceErrors },
  } = useForm<AddPriceFormValues>({
    resolver: zodResolver(addPriceSchema),
    defaultValues: { currency: 'NGN' },
  });

  const pricingBaseUnit = pricingProduct?.prices.find((p) => p.isBaseUnit) ?? pricingProduct?.prices[0];
  const newPriceUnitName = watchPrice('unitName');
  const isNewNonBaseUnit =
    !!pricingBaseUnit &&
    !!newPriceUnitName?.trim() &&
    !pricingProduct?.prices.some(
      (p) => p.unitName.trim().toLowerCase() === newPriceUnitName.trim().toLowerCase(),
    );

  // ── Mutations ────────────────────────────────────────────────────────────────

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateProductRequest }) =>
      productsApi.update(id, data),
    onSuccess: () => {
      toast.success('Product updated!');
      qc.invalidateQueries({ queryKey: ['business-products'] });
      qc.invalidateQueries({ queryKey: ['inventory-cover'] });   // a new cost price changes the stock value
      setEditProduct(null);
      setEditImages([]);
      setEditPhotosTouched(false);
      resetEdit();
    },
    onError: (error) => toast.error(getApiError(error, 'Failed to update product.')),
  });

  // Hide a product from shoppers, or show it again, straight from the product card.
  const visibilityMutation = useMutation({
    mutationFn: ({ id, hidden }: { id: number; hidden: boolean; name: string }) => productsApi.update(id, { hidden }),
    onSuccess: (_product, { hidden, name }) => {
      toast.success(hidden ? `“${name}” is hidden from shoppers.` : `“${name}” is visible in your store again.`);
      qc.invalidateQueries({ queryKey: ['business-products'] });
      qc.invalidateQueries({ queryKey: ['storefront-editor', 'my-products'] });
    },
    onError: (error) => toast.error(getApiError(error, 'Could not change whether this product is shown.')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => productsApi.delete(id),
    onSuccess: () => {
      toast.success('Product deleted.');
      qc.invalidateQueries({ queryKey: ['business-products'] });
      setDeleteProduct(null);
    },
    onError: (error) => toast.error(getApiError(error, 'Failed to delete product.')),
  });

  const saveInventoryMutation = useMutation({
    mutationFn: async ({ productId, quantity }: { productId: number; quantity: number }) => {
      if (inventory) return inventoryApi.update(productId, quantity);
      return inventoryApi.create({ productId, quantity });
    },
    onSuccess: (_saved, { productId }) => {
      toast.success('Stock updated.');
      qc.invalidateQueries({ queryKey: ['inventory', productId] });
      qc.invalidateQueries({ queryKey: ['business-products'] });   // stock moves the product's status
      qc.invalidateQueries({ queryKey: ['inventory-cover'] });
      setInventoryProduct(null);
      setInventoryQty('');
    },
    onError: (error) => toast.error(getApiError(error, 'Failed to update inventory.')),
  });

  // Stock added from the edit dialog's "none left" prompt: the dialog stays open.
  const editStockMutation = useMutation({
    mutationFn: ({ productId, quantity }: { productId: number; quantity: number }) => inventoryApi.update(productId, quantity),
    onSuccess: (_saved, { productId }) => {
      toast.success('Stock updated.');
      setEditStockQty('');
      qc.invalidateQueries({ queryKey: ['inventory', productId] });
      qc.invalidateQueries({ queryKey: ['business-products'] });
      qc.invalidateQueries({ queryKey: ['inventory-cover'] });
    },
    onError: (error) => toast.error(getApiError(error, 'Could not update the stock.')),
  });

  // Sell without counting stock: the product can be ordered in any quantity until a quantity is set again.
  const stopTrackingMutation = useMutation({
    mutationFn: (productId: number) => inventoryApi.stopTracking(productId),
    onSuccess: (_r, productId) => {
      toast.success('Stock is no longer tracked. Customers can order any quantity.');
      qc.resetQueries({ queryKey: ['inventory', productId] });   // back to "not tracked" (no stock record)
      qc.invalidateQueries({ queryKey: ['business-products'] });
      qc.invalidateQueries({ queryKey: ['inventory-cover'] });
      setInventoryProduct(null);
      setInventoryQty('');
    },
    onError: (error) => toast.error(getApiError(error, 'Could not stop tracking stock.')),
  });

  const addPriceMutation = useMutation({
    mutationFn: ({ productId, dto }: { productId: number; dto: AddPriceFormValues }) =>
      pricingApi.addPrice(productId, dto),
    onSuccess: (newPrice) => {
      toast.success('Price added!');
      qc.invalidateQueries({ queryKey: ['business-products'] });
      if (pricingProduct) {
        setPricingProduct((prev) =>
          prev ? { ...prev, prices: [...prev.prices, newPrice as unknown as PriceDetail] } : prev,
        );
      }
      resetPrice();
      setConversionDirection('new-per-base');
    },
    onError: (error) => toast.error(getApiError(error, 'Failed to add price.')),
  });

  const deletePriceMutation = useMutation({
    mutationFn: (priceId: number) => pricingApi.deletePrice(priceId),
    onSuccess: (_, priceId) => {
      toast.success('Price removed.');
      qc.invalidateQueries({ queryKey: ['business-products'] });
      if (pricingProduct) {
        setPricingProduct((prev) =>
          prev ? { ...prev, prices: prev.prices.filter((p) => p.id !== priceId) } : prev,
        );
      }
    },
    onError: (error) => toast.error(getApiError(error, 'Failed to delete price.')),
  });

  const createCategoryMutation = useMutation({
    mutationFn: (name: string) => categoriesApi.createForBusiness({ name }),
    onSuccess: (category) => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      if (categoryDialogTarget === 'edit') setEditValue('category', category.id);
      toast.success(`Category "${category.name}" added.`);
      setCategoryDialogTarget(null);
      setNewCategoryName('');
    },
    onError: (error) => toast.error(getApiError(error, 'Failed to add category.')),
  });

  const openEditDialog = (product: Product) => {
    setEditProduct(product);
    setEditStockQty('');
    setEditImages(productImages(product));
    setEditPhotosTouched(false);
    setEditHidden(product.hidden ?? false);
    const cost = costPriceOf(product);
    setEditCostText(cost != null ? String(cost) : '');
    setEditCostTouched(false);
    resetEdit({
      name: product.name,
      type: product.type ?? '',
      description: product.description ?? '',
      category: product.category ?? undefined,
      status: product.status,
    });
  };

  // ── Product form body (edit dialog) ─────────────────────────────────────────

  // A plain function (not a component) so the photo manager inside keeps its state while the form re-renders.
  const renderProductFormFields = ({
    reg,
    ctrl,
    errs,
    onNewCategory,
  }: {
    reg: typeof registerEdit;
    ctrl: typeof controlEdit;
    errs: typeof editErrors;
    onNewCategory: () => void;
  }) => (
    <>
      <div className="space-y-1.5">
        <Label className="text-sm font-medium text-(--d-ink)">Product Name *</Label>
        <Input placeholder="e.g. Fresh Tomatoes" {...reg('name')} />
        {errs.name && <p className="text-xs text-destructive">{errs.name.message}</p>}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-sm font-medium text-(--d-ink)">Type</Label>
          <Input placeholder="Vegetable" {...reg('type')} />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-medium text-(--d-ink)">Category</Label>
            <button
              type="button"
              onClick={onNewCategory}
              className="text-xs font-medium text-primary hover:underline"
            >
              + New
            </button>
          </div>
          <Controller
            name="category"
            control={ctrl}
            render={({ field }) => (
              <Select
                value={field.value ? String(field.value) : ''}
                onValueChange={(v) => field.onChange(Number(v))}
              >
                <SelectTrigger>
                  {field.value
                    ? (categories?.find((c) => c.id === field.value)?.name ?? String(field.value))
                    : <span className="text-muted-foreground">Select…</span>}
                </SelectTrigger>
                <SelectContent>
                  {categories?.length ? (
                    categories.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.name}
                      </SelectItem>
                    ))
                  ) : (
                    <div className="px-2 py-1.5 text-sm text-muted-foreground">
                      No categories yet — use &quot;+ New&quot; above to add one
                    </div>
                  )}
                </SelectContent>
              </Select>
            )}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium text-(--d-ink)">Description</Label>
        <Textarea placeholder="Describe the product…" {...reg('description')} rows={3} aria-invalid={!!errs.description} />
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs text-destructive">{errs.description?.message}</p>
          <CharCount value={editDescription} max={PRODUCT_DESCRIPTION_MAX} className="shrink-0" />
        </div>
      </div>

      {/* Photos */}
      <div className="space-y-1.5">
        <Label className="text-sm font-medium text-(--d-ink)">Product photos</Label>
        <ProductImagesField
          value={editImages}
          onChange={(urls) => {
            setEditImages(urls);
            setEditPhotosTouched(true);
          }}
          onBusyChange={setEditImageUploading}
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium text-(--d-ink)">Status</Label>
        <Controller
          name="status"
          control={ctrl}
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger>
                <SelectValue>{field.value ? formatStatus(field.value) : undefined}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="IN_STOCK">In Stock</SelectItem>
                <SelectItem value="LOW_STOCK">Low Stock</SelectItem>
                <SelectItem value="OUT_OF_STOCK">Out of Stock</SelectItem>
                <SelectItem value="COMING_SOON">Coming Soon</SelectItem>
              </SelectContent>
            </Select>
          )}
        />
      </div>

      {(() => {
        const base = editProduct?.prices?.find((p) => p.isBaseUnit) ?? editProduct?.prices?.[0];
        const unit = base?.unitName ?? 'unit';
        const margin = base?.currency === 'NGN' ? marginOf(base.price, parseAmount(editCostText)) : null;
        return (
          <div className="space-y-1.5">
            <Label htmlFor="product-cost" className="text-sm font-medium text-(--d-ink)">
              What it costs you per {unit} <span className="font-normal text-(--d-muted)">(optional)</span>
            </Label>
            <div className="relative sm:max-w-xs">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-(--d-muted)" aria-hidden="true">₦</span>
              <Input
                id="product-cost"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                className="pl-7"
                value={editCostText}
                onChange={(e) => {
                  setEditCostText(cleanAmountText(e.target.value));
                  setEditCostTouched(true);
                }}
              />
            </div>
            {margin ? (
              <p className={`text-xs ${margin.amount < 0 ? 'text-red-600' : 'text-emerald-700'}`} aria-live="polite">
                {margin.amount < 0
                  ? `You would lose ${formatNaira(Math.abs(margin.amount))} on each ${unit} sold.`
                  : `You make ${formatNaira(margin.amount)} on each ${unit} (${margin.pct}% margin).`}
              </p>
            ) : (
              <p className="text-xs text-(--d-muted)">Only you see this. It is used to work out your profit and the value of your stock.</p>
            )}
          </div>
        );
      })()}

      <div className="flex items-center justify-between gap-4 rounded-xl border border-(--d-line-strong) bg-(--d-surface-2) px-3.5 py-3">
        <div className="min-w-0">
          <Label htmlFor="product-visible" className="text-sm font-medium text-(--d-ink)">
            Show in your store
          </Label>
          <p className="mt-0.5 text-xs text-(--d-muted)">
            {editHidden
              ? 'Hidden: shoppers can’t see or buy this product. It stays here and you can show it again any time.'
              : 'Shoppers can see and buy this product. Turn off to hide it without deleting it.'}
          </p>
        </div>
        <Switch id="product-visible" checked={!editHidden} onCheckedChange={(visible) => setEditHidden(!visible)} aria-label="Show this product in your store" />
      </div>
    </>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        subtitle={`${data?.totalElements ?? 0} total products`}
        action={
          canEdit ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" data-tour="bulk-upload" onClick={() => router.push('/dashboard/products/bulk')}>
                <FileSpreadsheet className="h-4 w-4 mr-2" />
                Upload a spreadsheet
              </Button>
              <Button
                data-tour="add-product"
                onClick={() => router.push('/dashboard/products/new')}
                className="bg-(--d-strong) text-white hover:bg-(--d-strong)/90"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add product
              </Button>
            </div>
          ) : undefined
        }
      />

      {/* ── Product grid ─────────────────────────────────────────────────────── */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : !data?.content?.length ? (
        <div className="bg-(--d-surface) rounded-2xl shadow-card-md">
          <EmptyState
            icon={Package}
            title={canEdit ? 'Add your first product' : 'No products yet'}
            subtitle={canEdit ? 'Add a photo, a price, and how much you have. It takes about a minute.' : 'Products the business adds will show here.'}
            action={canEdit ? { label: 'Add a product', onClick: () => router.push('/dashboard/products/new') } : undefined}
          />
        </div>
      ) : (
        <>
          <ul className="divide-y divide-(--d-line) overflow-hidden rounded-2xl border border-(--d-line) bg-(--d-surface)">
            {data.content.map((product) => {
              const cover = productImages(product)[0];
              const base = product.prices?.find((p) => p.isBaseUnit) ?? product.prices?.[0];
              const others = (product.prices?.length ?? 0) - 1;
              const margin = base && base.currency === 'NGN' ? marginOf(base.price, costPriceOf(product)) : null;
              return (
                <li key={product.id} className="flex items-center gap-4 px-4 py-3 sm:px-5">
                  <button
                    type="button"
                    onClick={() => canEdit && openEditDialog(product)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    aria-label={canEdit ? `Edit ${product.name}` : product.name}
                  >
                    <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-(--d-muted-bg)">
                      {cover ? (
                        <Image src={cover} alt="" fill sizes="48px" unoptimized={!canOptimizeImage(cover)} className={cn('object-cover', product.hidden && 'opacity-45 grayscale')} />
                      ) : (
                        <Package className="absolute inset-0 m-auto h-5 w-5 text-(--d-faint)" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-(--d-ink)">{product.name}</span>
                        {product.hidden && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-(--d-muted-bg) px-2 py-0.5 text-[10px] font-medium text-(--d-muted)">
                            <EyeOff className="h-3 w-3" /> Hidden
                          </span>
                        )}
                      </span>
                      {base ? (
                        <span className="block truncate text-xs text-(--d-muted)">
                          <span className="font-semibold text-(--d-ink)">
                            {base.currency === 'NGN' ? '₦' : `${base.currency} `}{base.price.toLocaleString()}
                          </span>
                          {' / '}{base.unitName}
                          {others > 0 && ` · +${others} more`}
                          {margin && (margin.amount < 0
                            ? <span className="text-red-600"> · below cost</span>
                            : <span> · {margin.pct}% margin</span>)}
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs text-amber-700"><AlertCircle className="h-3 w-3" /> No price yet: customers can&apos;t buy it</span>
                      )}
                    </span>
                  </button>
                  {typeof product.stock === 'number' && (
                    <span className={cn('hidden w-24 shrink-0 text-right text-xs tabular-nums sm:block', product.stock <= 0 ? 'font-medium text-red-600' : 'text-(--d-muted)')}>
                      {product.stock <= 0 ? 'None left' : `${product.stock.toLocaleString()} in stock`}
                    </span>
                  )}
                  <span className="hidden shrink-0 md:block"><StatusBadge status={product.status} type="product" /></span>
                  {(canEdit || canStock) && (
                    <DropdownMenu>
                      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" data-tour="product-menu" aria-label={`Options for ${product.name}`} />}>
                        <MoreHorizontal className="h-4 w-4" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {canEdit && (
                          <DropdownMenuItem onClick={() => openEditDialog(product)}>
                            <Pencil className="mr-2 h-4 w-4" /> Edit
                          </DropdownMenuItem>
                        )}
                        {canEdit && (
                          <DropdownMenuItem onClick={() => { setPricingProduct(product); resetPrice(); }}>
                            <Tag className="mr-2 h-4 w-4" /> Prices
                          </DropdownMenuItem>
                        )}
                        {canStock && (
                          <DropdownMenuItem onClick={() => { setInventoryProduct(product); setInventoryQty(''); }}>
                            <Boxes className="mr-2 h-4 w-4" /> Update stock
                          </DropdownMenuItem>
                        )}
                        {canEdit && (
                          <DropdownMenuItem onClick={() => visibilityMutation.mutate({ id: product.id, hidden: !product.hidden, name: product.name })}>
                            {product.hidden ? <Eye className="mr-2 h-4 w-4" /> : <EyeOff className="mr-2 h-4 w-4" />}
                            {product.hidden ? 'Show in store' : 'Hide from store'}
                          </DropdownMenuItem>
                        )}
                        {canEdit && (
                          <DropdownMenuItem onClick={() => setDeleteProduct(product)} className="text-rose-700">
                            <Trash2 className="mr-2 h-4 w-4" /> Delete
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </li>
              );
            })}
          </ul>

          <PaginationControls
            page={page}
            totalPages={data.totalPages}
            isFirst={data.first}
            isLast={data.last}
            onPrev={() => setPage((p) => p - 1)}
            onNext={() => setPage((p) => p + 1)}
          />
        </>
      )}

      {/* ── Edit product dialog ───────────────────────────────────────────────── */}
      <Dialog
        open={!!editProduct}
        onOpenChange={(open) => {
          if (!open) { setEditProduct(null); setEditImages([]); setEditPhotosTouched(false); resetEdit(); }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit — {editProduct?.name}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={handleSubmitEdit((d) => {
              if (!editProduct) return;
              // Photos travel separately from the form fields, and only when the seller changed them (an empty list removes them all).
              const { images: _ignored, ...fields } = d;
              void _ignored;
              const data: WithCostPrice<UpdateProductRequest> = {
                ...fields,
                ...(editPhotosTouched ? { images: editImages } : {}),
                ...(editHidden !== (editProduct.hidden ?? false) ? { hidden: editHidden } : {}),
                // A blank box clears the cost (null); an untouched one leaves it as it is.
                ...(editCostTouched ? { costPrice: parseAmount(editCostText) } : {}),
              };
              updateMutation.mutate({ id: editProduct.id, data });
            })}
            className="space-y-4 mt-2"
          >
            {renderProductFormFields({
              reg: registerEdit,
              ctrl: controlEdit,
              errs: editErrors,
              onNewCategory: () => setCategoryDialogTarget('edit'),
            })}
            {stockBlocksSale && editProduct && (
              <div role="alert" className="space-y-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-950 dark:bg-amber-500/15 dark:text-amber-100">
                <p>
                  <span className="font-semibold">None left in stock, so customers still can&apos;t buy this.</span>{' '}
                  {canStock
                    ? 'Add the stock you have, or sell it without counting stock.'
                    : 'Ask someone who can change stock to add it.'}
                </p>
                {canStock && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      type="number"
                      min="1"
                      step="1"
                      inputMode="numeric"
                      aria-label="Stock you have"
                      placeholder="Stock you have"
                      value={editStockQty}
                      onChange={(e) => setEditStockQty(e.target.value)}
                      className="h-8 w-36 bg-(--d-surface)"
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={!(Number(editStockQty) > 0) || editStockMutation.isPending}
                      onClick={() => editStockMutation.mutate({ productId: editProduct.id, quantity: Number(editStockQty) })}
                    >
                      Add stock
                    </Button>
                    <span className="text-xs opacity-70">or</span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={stopTrackingMutation.isPending}
                      onClick={() => stopTrackingMutation.mutate(editProduct.id)}
                    >
                      Sell without tracking stock
                    </Button>
                  </div>
                )}
              </div>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditProduct(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-(--d-strong) text-white hover:bg-(--d-strong)/90"
                disabled={updateMutation.isPending || editImageUploading}
              >
                {updateMutation.isPending ? 'Saving…' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Delete confirmation ───────────────────────────────────────────────── */}
      <Dialog
        open={!!deleteProduct}
        onOpenChange={(open: boolean) => { if (!open) setDeleteProduct(null); }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete &quot;{deleteProduct?.name}&quot;?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-(--d-muted) mt-1">
            This will permanently remove the product from your store. Existing orders are not
            affected.
          </p>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="outline" onClick={() => setDeleteProduct(null)}>
              Cancel
            </Button>
            <Button
              className="bg-red-600 hover:bg-red-700 text-white"
              disabled={deleteMutation.isPending}
              onClick={() => deleteProduct && deleteMutation.mutate(deleteProduct.id)}
            >
              {deleteMutation.isPending ? 'Deleting…' : 'Delete Product'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Inventory dialog ──────────────────────────────────────────────────── */}
      <Dialog
        open={!!inventoryProduct}
        onOpenChange={(open) => { if (!open) setInventoryProduct(null); }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Stock — {inventoryProduct?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            {inventoryBaseUnit ? (
              <p className="text-xs text-(--d-muted)">
                Stock is tracked in <span className="font-medium text-(--d-ink)">{inventoryBaseUnit.unitName}</span>
                {inventoryProduct && inventoryProduct.prices.length > 1 ? ' — other units convert automatically' : ''}.
              </p>
            ) : (
              <p className="text-xs text-destructive">
                Add a price/unit for this product before setting inventory.
              </p>
            )}
            {inventory ? (
              <div className="flex items-center justify-between p-3 rounded-xl bg-(--d-surface-2)">
                <span className="text-sm text-(--d-muted)">Current stock</span>
                <span className="font-bold text-(--d-ink)">{inventory.quantity}</span>
              </div>
            ) : !inventoryLoading && inventoryBaseUnit ? (
              <p className="rounded-xl bg-(--d-surface-2) p-3 text-sm text-(--d-muted)">
                <span className="font-medium text-(--d-ink)">Stock isn&apos;t tracked.</span> Customers can order any quantity. Enter how many you have to start counting.
              </p>
            ) : null}
            <div className="space-y-1.5">
              <Label className="text-sm font-medium text-(--d-ink)">New Quantity</Label>
              <Input
                type="number"
                min="0"
                step="1"
                placeholder="e.g. 500"
                value={inventoryQty}
                onChange={(e) => setInventoryQty(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3">
              {inventory && inventoryProduct && (
                <button
                  type="button"
                  disabled={stopTrackingMutation.isPending}
                  onClick={() => stopTrackingMutation.mutate(inventoryProduct.id)}
                  className="mr-auto text-xs font-medium text-(--d-muted) underline-offset-2 hover:text-(--d-ink) hover:underline"
                >
                  Sell without tracking stock
                </button>
              )}
              <Button variant="outline" onClick={() => setInventoryProduct(null)}>
                Cancel
              </Button>
              <Button
                className="bg-(--d-strong) text-white hover:bg-(--d-strong)/90"
                disabled={!inventoryQty || !inventoryBaseUnit || saveInventoryMutation.isPending}
                onClick={() => {
                  if (!inventoryProduct) return;
                  saveInventoryMutation.mutate({
                    productId: inventoryProduct.id,
                    quantity: Number(inventoryQty),
                  });
                }}
              >
                {saveInventoryMutation.isPending ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Pricing dialog ────────────────────────────────────────────────────── */}
      <Dialog
        open={!!pricingProduct}
        onOpenChange={(open) => { if (!open) { setPricingProduct(null); resetPrice(); setConversionDirection('new-per-base'); } }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Prices — {pricingProduct?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-5 mt-2">
            {pricingProduct?.prices?.length ? (
              <div className="space-y-2">
                <p className="text-[10px] font-bold text-(--d-muted) uppercase tracking-[0.1em]">
                  Current Prices
                </p>
                {pricingProduct.prices.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-(--d-surface-2)"
                  >
                    <div>
                      <span className="font-semibold text-sm text-(--d-ink)">
                        {p.currency} {p.price.toLocaleString()}
                      </span>
                      <span className="text-xs text-(--d-muted) ml-2">per {p.unitName}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0 text-(--d-faint) hover:text-red-500 hover:bg-red-50"
                      disabled={deletePriceMutation.isPending}
                      onClick={() => deletePriceMutation.mutate(p.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-(--d-muted) text-center py-2">No prices set yet.</p>
            )}

            <div className="border-t border-[rgba(9,20,38,0.06)] pt-4 space-y-3">
              <p className="text-[10px] font-bold text-(--d-muted) uppercase tracking-[0.1em]">
                Add New Price
              </p>
              <form
                onSubmit={handleSubmitPrice((values) => {
                  if (!pricingProduct) return;
                  const dto =
                    conversionDirection === 'base-per-new' && values.conversionFactor
                      ? { ...values, conversionFactor: 1 / values.conversionFactor }
                      : values;
                  addPriceMutation.mutate({ productId: pricingProduct.id, dto });
                })}
                className="space-y-3"
              >
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium text-(--d-ink)">Unit Name</Label>
                  <Input placeholder="e.g. Bag, Carton, Piece" {...registerPrice('unitName')} />
                  {priceErrors.unitName && (
                    <p className="text-xs text-destructive">{priceErrors.unitName.message}</p>
                  )}
                </div>
                {isNewNonBaseUnit && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label className="text-sm font-medium text-(--d-ink)">
                        How many {conversionDirection === 'new-per-base' ? newPriceUnitName : pricingBaseUnit?.unitName} equal 1 {conversionDirection === 'new-per-base' ? pricingBaseUnit?.unitName : newPriceUnitName}?
                      </Label>
                      <button
                        type="button"
                        onClick={() =>
                          setConversionDirection((d) => (d === 'new-per-base' ? 'base-per-new' : 'new-per-base'))
                        }
                        className="shrink-0 text-xs text-(--d-accent) hover:underline flex items-center gap-1"
                      >
                        <ArrowLeftRight className="h-3 w-3" />
                        Switch
                      </button>
                    </div>
                    <Input
                      type="number"
                      min="0"
                      step="0.000001"
                      placeholder="e.g. 12"
                      {...registerPrice('conversionFactor', { valueAsNumber: true })}
                    />
                    {priceErrors.conversionFactor && (
                      <p className="text-xs text-destructive">{priceErrors.conversionFactor.message}</p>
                    )}
                    <p className="text-xs text-(--d-muted)">
                      Stock is tracked in {pricingBaseUnit?.unitName} — we need this to convert.
                    </p>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-(--d-ink)">Price</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      {...registerPrice('price', { valueAsNumber: true })}
                    />
                    {priceErrors.price && (
                      <p className="text-xs text-destructive">{priceErrors.price.message}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium text-(--d-ink)">Currency</Label>
                    <Controller
                      name="currency"
                      control={controlPrice}
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger>
                            <SelectValue>
                              {{ NGN: 'NGN ₦', USD: 'USD $' }[field.value as string] ?? field.value}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="NGN">NGN ₦</SelectItem>
                            <SelectItem value="USD">USD $</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                </div>
                <Button
                  type="submit"
                  className="w-full bg-(--d-strong) text-white hover:bg-(--d-strong)/90"
                  disabled={
                    addPriceMutation.isPending ||
                    (isNewNonBaseUnit && !watchPrice('conversionFactor'))
                  }
                >
                  {addPriceMutation.isPending ? 'Adding…' : 'Add Price'}
                </Button>
              </form>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── New category dialog ───────────────────────────────────────────────── */}
      <Dialog
        open={categoryDialogTarget !== null}
        onOpenChange={(open) => { if (!open) { setCategoryDialogTarget(null); setNewCategoryName(''); } }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>New Category</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (newCategoryName.trim()) createCategoryMutation.mutate(newCategoryName.trim());
            }}
            className="space-y-4 mt-2"
          >
            <div className="space-y-1.5">
              <Label className="text-sm font-medium text-(--d-ink)">Name *</Label>
              <Input
                placeholder="e.g. Fresh Produce"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                autoFocus
              />
              <p className="text-xs text-muted-foreground">
                Categories are shared across the marketplace — if one with this name already exists, it&apos;ll be reused.
              </p>
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <Button type="button" variant="outline" onClick={() => setCategoryDialogTarget(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-(--d-strong) text-white hover:bg-(--d-strong)/90"
                disabled={!newCategoryName.trim() || createCategoryMutation.isPending}
              >
                {createCategoryMutation.isPending ? 'Adding…' : 'Add Category'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
