'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import PageHeader from '@/components/ui/page-header';
import BulkProductUpload from '@/components/features/products/bulk-product-upload';
import { productsApi } from '@/lib/api/products';
import { useMyAccess } from '@/hooks/use-my-access';

/** Add many products at once from an Excel or CSV file (or cells pasted from a spreadsheet). */
export default function BulkProductsPage() {
  const { access, can } = useMyAccess();
  const allowed = !access || can('PRODUCTS_MANAGE');

  return (
    <div className="space-y-6">
      <Link href="/dashboard/products" className="inline-flex items-center gap-1.5 text-sm text-(--d-muted) hover:text-(--d-ink)">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Products
      </Link>
      <PageHeader title="Upload a spreadsheet" subtitle="Add many products at once from Excel, Google Sheets or a CSV file." />
      {allowed ? (
        <BulkProductUpload target={productsApi.bulk} productsHref="/dashboard/products" />
      ) : (
        <p className="rounded-2xl bg-(--d-surface) p-6 text-sm text-(--d-muted) shadow-card-md">
          Your role doesn’t include adding products. Ask the store’s owner if you need to.
        </p>
      )}
    </div>
  );
}
