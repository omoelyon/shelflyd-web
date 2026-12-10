import apiClient from './client';
import type { Product, PagedProducts, CreateProductRequest, QuickProductRequest, UpdateProductRequest } from '@/types';
import type { BulkRowRequest } from '@/lib/bulk-products';

export interface BulkCheckResult {
  rows: number;
  ready: number;
  /** Category names that don't exist yet and will be created. */
  newCategories: string[];
  /** Only rows with problems; `row` counts from 0 in the order sent. */
  problems: { row: number; problems: string[] }[];
}

export interface BulkImportResult {
  created: number;
  newCategories: string[];
}

/** Bulk upload calls for one store: the seller's own, or (for Shelflyd staff) any store by id. */
export interface BulkProductsTarget {
  check: (rows: BulkRowRequest[]) => Promise<BulkCheckResult>;
  import: (rows: BulkRowRequest[]) => Promise<BulkImportResult>;
}

export const productsApi = {
  listAll: async (page = 0, size = 15, category?: string): Promise<PagedProducts> => {
    const res = await apiClient.get('/products', {
      params: { page, size, ...(category && { category }) },
    });
    return res.data;
  },

  getByUuid: async (uuid: string): Promise<Product> => {
    const res = await apiClient.get(`/products/${uuid}`);
    return res.data;
  },

  listByBusiness: async (businessId: number, page = 0, size = 15, category?: string): Promise<PagedProducts> => {
    const res = await apiClient.get(`/businesses/${businessId}/products`, {
      params: { page, size, ...(category && { category }) },
    });
    return res.data;
  },

  create: async (data: CreateProductRequest): Promise<Product> => {
    const res = await apiClient.post('/business/products', data);
    return res.data;
  },

  /** Creates the product, its first unit and price, and optional stock in one call. */
  createQuick: async (data: QuickProductRequest): Promise<Product> => {
    const res = await apiClient.post('/business/products/quick', data);
    return res.data;
  },

  /** The seller's own store: check a spreadsheet (saves nothing), then add every row or none. */
  bulk: {
    check: async (rows: BulkRowRequest[]): Promise<BulkCheckResult> => (await apiClient.post('/business/products/bulk/check', { rows })).data,
    import: async (rows: BulkRowRequest[]): Promise<BulkImportResult> => (await apiClient.post('/business/products/bulk', { rows })).data,
  } satisfies BulkProductsTarget,

  /** Shelflyd staff adding products to a store for its owner. */
  adminForStore: (businessId: number) => ({
    createQuick: async (data: QuickProductRequest): Promise<Product> =>
      (await apiClient.post(`/admin/businesses/${businessId}/products/quick`, data)).data,
    bulk: {
      check: async (rows: BulkRowRequest[]): Promise<BulkCheckResult> =>
        (await apiClient.post(`/admin/businesses/${businessId}/products/bulk/check`, { rows })).data,
      import: async (rows: BulkRowRequest[]): Promise<BulkImportResult> =>
        (await apiClient.post(`/admin/businesses/${businessId}/products/bulk`, { rows })).data,
    } satisfies BulkProductsTarget,
  }),

  update: async (id: number, data: UpdateProductRequest): Promise<Product> => {
    const res = await apiClient.patch(`/business/products/${id}`, data);
    return res.data;
  },

  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`/business/products/${id}`);
  },

  adminListAll: async (page = 0, size = 15): Promise<PagedProducts> => {
    const res = await apiClient.get('/admin/products', { params: { page, size } });
    return res.data;
  },
};
