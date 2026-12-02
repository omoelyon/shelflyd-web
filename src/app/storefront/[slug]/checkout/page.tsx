'use client';

import { use, useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { cartApi } from '@/lib/api/cart';
import { storefrontApi } from '@/lib/api/storefront';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { checkoutSchema, type CheckoutFormValues } from '@/lib/validations';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { CartLinesSummary } from '@/components/features/orders/set-summary';
import { toast } from 'sonner';
import { getApiError } from '@/lib/utils';
import { Truck, Store, MapPin, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import DeliveryMethodPicker, { type DeliveryMethodValue } from '@/components/features/checkout/delivery-method-picker';
import PickupStationPicker from '@/components/features/checkout/pickup-station-picker';
import PaymentMethodPicker, { type PaymentMethod } from '@/components/features/checkout/payment-method-picker';
import { pickupApi } from '@/lib/api/pickup';
import { useRouter } from 'next/navigation';

interface Props {
  params: Promise<{ slug: string }>;
}

function StorefrontCheckoutContent({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const cartId = Number(searchParams.get('cartId'));

  const { data: carts, isLoading: cartLoading } = useQuery({
    queryKey: ['carts'],
    queryFn: cartApi.getAll,
  });

  const cart = carts?.find((c) => c.cartId === cartId);

  const { data: locations } = useQuery({
    queryKey: ['storefront', slug, 'delivery-locations'],
    queryFn: () => storefrontApi.getDeliveryLocations(slug),
    enabled: !!slug,
  });

  const {
    control,
    handleSubmit,
    watch,
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { orderType: 'PICKUP' },
  });

  const orderType = watch('orderType');
  const [delivery, setDelivery] = useState<DeliveryMethodValue>({ mode: 'flat' });
  const router = useRouter();

  const { data: stations = [] } = useQuery({
    queryKey: ['storefront', slug, 'pickup-locations'],
    queryFn: () => pickupApi.forStore(slug),
    enabled: !!slug,
  });
  const [stationId, setStationId] = useState<number | null>(null);
  const cardAvailable = cart?.acceptsPayments !== false;
  const transferAvailable = cart?.acceptsTransfers === true;
  const transferBlocked = orderType === 'DELIVERY' && delivery.mode === 'courier' ? 'Not for courier delivery: choose pickup or a delivery area' : null;
  const [chosenMethod, setMethod] = useState<PaymentMethod | null>(null);
  const method: PaymentMethod = chosenMethod ?? (cardAvailable || !transferAvailable ? 'PAYSTACK' : 'TRANSFER');
  const effectiveMethod: PaymentMethod = method === 'TRANSFER' && (!transferAvailable || transferBlocked) ? 'PAYSTACK' : method;
  const canPay = effectiveMethod === 'TRANSFER' ? transferAvailable && !transferBlocked : cardAvailable;
  const needsStation = orderType === 'PICKUP' && stations.length > 0;

  const checkoutMutation = useMutation({
    mutationFn: (data: CheckoutFormValues) =>
      cartApi.checkout({
        cartId,
        orderType: data.orderType,
        locationId: data.orderType === 'DELIVERY' && delivery.mode === 'flat' ? delivery.locationId : undefined,
        contactName: data.orderType === 'DELIVERY' && delivery.mode === 'flat' ? delivery.contactName : undefined,
        contactPhone: data.orderType === 'DELIVERY' && delivery.mode === 'flat' ? delivery.contactPhone : undefined,
        addressLine: data.orderType === 'DELIVERY' && delivery.mode === 'flat' ? delivery.addressLine : undefined,
        city: data.orderType === 'DELIVERY' && delivery.mode === 'flat' ? delivery.city : undefined,
        state: data.orderType === 'DELIVERY' && delivery.mode === 'flat' ? delivery.state : undefined,
        courierRequestToken: data.orderType === 'DELIVERY' && delivery.mode === 'courier' ? delivery.courierRequestToken : undefined,
        courierServiceCode: data.orderType === 'DELIVERY' && delivery.mode === 'courier' ? delivery.courierServiceCode : undefined,
        courierId: data.orderType === 'DELIVERY' && delivery.mode === 'courier' ? delivery.courierId : undefined,
        pickupLocationId: data.orderType === 'PICKUP' && stations.length > 0 ? stationId ?? undefined : undefined,
        paymentMethod: effectiveMethod,
      }),
    onSuccess: (result) => {
      if (result.payment_type === 'transfer') {
        router.push(`/storefront/${slug}/payment/transfer?reference=${encodeURIComponent(result.reference)}`);
        return;
      }
      toast.success('Redirecting to payment...');
      window.location.href = result.url;
    },
    onError: (error) => toast.error(getApiError(error, 'Checkout failed. Please try again.')),
  });

  if (cartLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10 space-y-4">
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-6">
      <Link
        href="/cart"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to cart
      </Link>

      <h1 className="text-2xl font-bold">Checkout</h1>

      {/* Order summary */}
      {cart && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Order Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <CartLinesSummary cart={cart} />
            <div className="border-t pt-2 flex justify-between font-bold">
              <span>Total</span>
              <span className="text-primary">₦{cart.totalCost.toLocaleString()}</span>
            </div>
          </CardContent>
        </Card>
      )}

      <form onSubmit={handleSubmit((d) => checkoutMutation.mutate(d))} className="space-y-6">
        {/* Order type */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Fulfilment Method</CardTitle>
          </CardHeader>
          <CardContent>
            <Controller
              name="orderType"
              control={control}
              render={({ field }) => (
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: 'PICKUP', label: 'Pickup', icon: Store, desc: 'Collect from store' },
                    { value: 'DELIVERY', label: 'Delivery', icon: Truck, desc: 'Delivered to you' },
                  ].map(({ value, label, icon: Icon, desc }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => field.onChange(value)}
                      className={`p-4 rounded-xl border-2 text-left transition-colors ${
                        field.value === value
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-muted-foreground'
                      }`}
                    >
                      <Icon className={`h-5 w-5 mb-2 ${field.value === value ? 'text-primary' : 'text-muted-foreground'}`} />
                      <p className="font-medium text-sm">{label}</p>
                      <p className="text-xs text-muted-foreground">{desc}</p>
                    </button>
                  ))}
                </div>
              )}
            />
          </CardContent>
        </Card>

        {/* Delivery method */}
        {orderType === 'DELIVERY' && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Delivery
              </CardTitle>
            </CardHeader>
            <CardContent>
              <DeliveryMethodPicker
                cartId={cartId}
                locations={locations}
                value={delivery}
                onChange={setDelivery}
              />
            </CardContent>
          </Card>
        )}

        {needsStation && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><MapPin className="h-4 w-4" /> Pickup station</CardTitle>
            </CardHeader>
            <CardContent>
              <PickupStationPicker stations={stations} value={stationId} onChange={setStationId} />
            </CardContent>
          </Card>
        )}

        {(transferAvailable || cardAvailable) && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Payment method</CardTitle>
            </CardHeader>
            <CardContent>
              <PaymentMethodPicker value={effectiveMethod} onChange={setMethod} cardAvailable={cardAvailable}
                transferAvailable={transferAvailable} transferBlockedReason={transferBlocked} />
            </CardContent>
          </Card>
        )}

        {!cardAvailable && !transferAvailable && (
          <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
            This store isn&apos;t taking payments yet. You can still look around and check back soon.
          </p>
        )}

        <Button
          type="submit"
          className="w-full bg-primary text-primary-foreground hover:opacity-90"
          size="lg"
          disabled={!canPay || checkoutMutation.isPending || (needsStation && !stationId) || (orderType === 'DELIVERY' && delivery.mode === 'flat' && !delivery.locationId)}
        >
          {checkoutMutation.isPending ? 'Processing...' : effectiveMethod === 'TRANSFER' ? 'Continue to bank transfer' : 'Pay Now'}
        </Button>
      </form>
    </div>
  );
}

export default function StorefrontCheckoutPage({ params }: Props) {
  const { slug } = use(params);
  return (
    <Suspense fallback={<div className="max-w-2xl mx-auto px-4 py-10"><Skeleton className="h-96 rounded-xl" /></div>}>
      <StorefrontCheckoutContent slug={slug} />
    </Suspense>
  );
}
