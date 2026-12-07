'use client';
import { dayLabel } from '@/lib/events';

import { use, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import Image from 'next/image';
import Link from 'next/link';
import { ordersApi } from '@/lib/api/orders';
import { deliveryApi } from '@/lib/api/delivery';
import { businessesApi } from '@/lib/api/businesses';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { OrderItemsList } from '@/components/features/orders/set-summary';
import OrderProgress from '@/components/features/orders/order-progress';
import BuyerCancelledCard from '@/components/features/orders/buyer-cancelled-card';
import { displayOrderStatus } from '@/lib/order-status';
import { orderStatusColors } from '@/lib/constants/status-colors';
import { useReorder } from '@/hooks/use-reorder';
import { ChevronLeft, ChevronRight, Package, MapPin, Store, RotateCcw, Truck, ExternalLink, Download, Ticket, CheckCircle, FileText } from 'lucide-react';
import type { ShipmentStatus } from '@/types';

const shipmentStatusLabel: Record<ShipmentStatus, string> = {
  PENDING: 'Booked',
  CONFIRMED: 'Confirmed with courier',
  PICKED_UP: 'Picked up by courier',
  IN_TRANSIT: 'In transit',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

interface Props {
  params: Promise<{ id: string }>;
}

export default function OrderDetailPage({ params }: Props) {
  const { id } = use(params);
  const orderId = Number(id);
  const reorder = useReorder();

  const { data: order, isLoading: orderLoading, isError } = useQuery({
    queryKey: ['my-order', orderId],
    queryFn: () => ordersApi.getMyOrderById(orderId),
  });

  const { data: items, isLoading: itemsLoading } = useQuery({
    queryKey: ['my-order-items', orderId],
    queryFn: () => ordersApi.getMyOrderItems(orderId),
    enabled: !!order,
  });

  const { data: deliveryLocation } = useQuery({
    queryKey: ['delivery-location', order?.deliveryLocationId],
    queryFn: () => deliveryApi.getById(order!.deliveryLocationId!),
    enabled: !!order?.deliveryLocationId,
  });

  const { data: business } = useQuery({
    queryKey: ['business', order?.businessId],
    queryFn: () => businessesApi.getById(order!.businessId),
    enabled: !!order?.businessId,
  });

  const { data: shipment } = useQuery({
    queryKey: ['my-order-shipment', orderId],
    queryFn: () => ordersApi.getMyOrderShipment(orderId),
    enabled: !!order,
  });

  // The recorded payment breakdown. Older orders only have a total, and a missing payment
  // is a 404 — both fall back silently to the computed figures below.
  const { data: paymentSummary } = useQuery({
    queryKey: ['my-order-payment-summary', orderId],
    queryFn: () => ordersApi.getMyPaymentSummary(orderId),
    enabled: !!order,
    retry: false,
  });
  const recorded = paymentSummary && paymentSummary.itemsAmount !== null ? paymentSummary : null;

  // SHF-14: this used to be shown as "Total" but never included the delivery fee for a
  // DELIVERY order — it was really just the item subtotal, understating what was paid.
  const subtotal = items?.reduce((acc, item) => acc + item.totalPrice, 0) ?? 0;
  const deliveryFee = order?.orderType === 'DELIVERY' ? (deliveryLocation?.amount ?? shipment?.cost ?? 0) : 0;
  const total = subtotal + deliveryFee;

  if (orderLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10 space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10 text-center space-y-4">
        <p className="text-muted-foreground">Order not found.</p>
        <Link href="/account/orders" className="text-sm text-primary hover:underline">
          Back to orders
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/account/orders" className="text-muted-foreground hover:text-foreground transition-colors">
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-2xl font-bold text-[#091426]">Order #{order.id}</h1>
          <Badge className={`text-xs font-medium border-0 ${orderStatusColors[displayOrderStatus(order, 'buyer').tone]}`}>
            {displayOrderStatus(order, 'buyer').label}
          </Badge>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href={`/account/orders/${orderId}/receipt`}
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-8 text-xs')}
          >
            <FileText className="h-3.5 w-3.5 mr-1.5" />
            Receipt
          </Link>
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            disabled={reorder.isPending}
            onClick={() => reorder.mutate(orderId)}
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
            {reorder.isPending ? 'Adding…' : 'Reorder'}
          </Button>
          {business && (
            <Link
              href={`/storefront/${business.slug}`}
              className="flex items-center gap-1 text-sm text-primary hover:underline"
            >
              <Store className="h-4 w-4" />
              Visit store
            </Link>
          )}
        </div>
      </div>

      {order.status === 'CANCELLED' ? (
        <BuyerCancelledCard order={order} paymentSummary={paymentSummary} />
      ) : (
        <OrderProgress order={order} />
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            {order.orderType === 'DELIVERY' ? 'Delivery' : 'Pickup'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {order.orderType === 'DELIVERY' ? (
            <p className="text-sm text-muted-foreground">
              {deliveryLocation?.location ?? 'Delivery details unavailable'}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">This order will be picked up in person.</p>
          )}
        </CardContent>
      </Card>

      {order.orderType === 'PICKUP' && order.pickupLocationName && (
        <Card>
          <CardContent className="flex items-start gap-3 py-4">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div className="text-sm">
              <p className="font-medium">
                {order.eventDay ? `Collect at ${order.pickupLocationName} on ${dayLabel(order.eventDay, true)}` : `Pick up at ${order.pickupLocationName}`}
              </p>
              {order.pickupLocationAddress && <p className="text-muted-foreground">{order.pickupLocationAddress}</p>}
            </div>
          </CardContent>
        </Card>
      )}

      {order.orderType === 'PICKUP' && order.status !== 'CANCELLED' && (
        <PickupPassCard orderId={orderId} collected={order.status === 'COMPLETED'} ready={!!order.readyForPickupAt} />
      )}

      {shipment && order.status !== 'CANCELLED' && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Truck className="h-4 w-4" />
              Courier Tracking
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium">{shipment.courierName ?? 'Courier'}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{shipmentStatusLabel[shipment.status]}</p>
            </div>
            {shipment.trackingUrl && (
              <a
                href={shipment.trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-primary hover:underline shrink-0"
              >
                Track package <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Package className="h-4 w-4" />
            Items
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {itemsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-lg" />)}
            </div>
          ) : !items?.length ? (
            <p className="text-sm text-muted-foreground">No items found for this order.</p>
          ) : (
            <OrderItemsList
              items={items}
              renderItem={(item) => {
              const content = (
                <>
                  <div className="relative h-14 w-14 rounded-lg overflow-hidden bg-muted shrink-0">
                    {item.image ? (
                      <Image src={item.image} alt={item.name} fill className="object-cover" unoptimized />
                    ) : (
                      <div className="absolute inset-0 bg-muted" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{item.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.unit} · {item.quantity}x · ₦{item.unitPrice.toLocaleString()} each
                    </p>
                    {item.note && (
                      <p className="text-xs italic text-muted-foreground mt-0.5">Note: {item.note}</p>
                    )}
                  </div>
                  <p className="font-semibold text-primary shrink-0">₦{item.totalPrice.toLocaleString()}</p>
                  {business && <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />}
                </>
              );
              return business ? (
                <Link
                  href={`/storefront/${business.slug}/products/${item.productId}`}
                  className="flex items-center gap-4 p-3 rounded-lg bg-muted/40 hover:bg-muted/70 transition-colors"
                >
                  {content}
                </Link>
              ) : (
                <div className="flex items-center gap-4 p-3 rounded-lg bg-muted/40">
                  {content}
                </div>
              );
            }}
            />
          )}
        </CardContent>
      </Card>

      {!!items?.length && (
        <div className="space-y-1.5 px-1">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Subtotal</span>
            <span className="tabular-nums">₦{(recorded?.itemsAmount ?? subtotal).toLocaleString()}</span>
          </div>
          {recorded ? (
            <>
              {!!recorded.deliveryFee && (
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>Delivery fee</span>
                  <span className="tabular-nums">₦{recorded.deliveryFee.toLocaleString()}</span>
                </div>
              )}
              {!!recorded.serviceFee && (
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>Service fee</span>
                  <span className="tabular-nums">₦{recorded.serviceFee.toLocaleString()}</span>
                </div>
              )}
              {!!recorded.processingFee && (
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>Payment processing fee</span>
                  <span className="tabular-nums">₦{recorded.processingFee.toLocaleString()}</span>
                </div>
              )}
            </>
          ) : (
            order.orderType === 'DELIVERY' && (
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>Delivery fee</span>
                <span className="tabular-nums">₦{deliveryFee.toLocaleString()}</span>
              </div>
            )
          )}
          <div className="flex items-center justify-between pt-1">
            <p className="text-sm font-medium">{recorded ? 'Total paid' : 'Total'}</p>
            <p className="text-xl font-bold text-primary">₦{(recorded?.total ?? total).toLocaleString()}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function PickupPassCard({ orderId, collected, ready }: { orderId: number; collected: boolean; ready: boolean }) {
  const { data: pass, isError } = useQuery({
    queryKey: ['my-order-pickup-pass', orderId],
    queryFn: () => ordersApi.getMyPickupPass(orderId),
    enabled: !collected,
    retry: false,
  });

  // The query hands back an object URL, so it must not outlive this component: gcTime 0 drops
  // the cached URL on unmount, and the effect below revokes it, so a stale one is never reused.
  const { data: imageUrl } = useQuery({
    queryKey: ['my-order-pickup-pass-image', orderId],
    queryFn: async () => URL.createObjectURL(await ordersApi.getMyPickupPassImage(orderId)),
    enabled: !!pass && !pass.collected,
    retry: false,
    gcTime: 0,
    staleTime: Infinity,
  });
  useEffect(() => {
    return () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, [imageUrl]);

  if (collected || pass?.collected) {
    return (
      <Card>
        <CardContent className="py-4 flex items-center gap-2 text-sm text-muted-foreground">
          <CheckCircle className="h-4 w-4" />
          Collected — this pickup pass has been used.
        </CardContent>
      </Card>
    );
  }

  // Older orders or a transient failure: the order page is still useful without the pass.
  if (isError || !pass) return null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Ticket className="h-4 w-4" />
          Pickup pass
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {ready && (
          <p className="rounded-lg bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 text-center">
            Ready for pickup — show this code at the store
          </p>
        )}
        {imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt={`Pickup pass for order #${orderId}`} className="mx-auto w-full max-w-xs rounded-lg border" />
        )}
        <div className="text-center">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Pickup code</p>
          <p className="text-3xl font-bold tracking-widest tabular-nums text-[#091426]">{pass.formattedCode}</p>
        </div>
        <p className="text-sm text-muted-foreground text-center">
          Show this image or the code at pickup. Someone else can collect for you — just send them this pass.
        </p>
        {imageUrl && (
          <a
            href={imageUrl}
            download={`shelflyd-pickup-order-${orderId}.png`}
            className="flex items-center justify-center gap-1.5 text-sm text-primary hover:underline"
          >
            <Download className="h-4 w-4" />
            Download pass
          </a>
        )}
      </CardContent>
    </Card>
  );
}
