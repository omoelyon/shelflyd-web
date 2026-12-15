'use client';

import { use, useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { cartApi } from '@/lib/api/cart';
import { deliveryApi } from '@/lib/api/delivery';
import { paymentsApi } from '@/lib/api/payments';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { checkoutSchema, type CheckoutFormValues } from '@/lib/validations';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { CartLinesSummary } from '@/components/features/orders/set-summary';
import { toast } from 'sonner';
import { getApiError } from '@/lib/utils';
import { Truck, Store, MapPin, CalendarDays } from 'lucide-react';
import EventCollectPicker, { eventCollectState } from '@/components/features/checkout/event-collect-picker';
import PickupStationPicker from '@/components/features/checkout/pickup-station-picker';
import PaymentMethodPicker, { type PaymentMethod } from '@/components/features/checkout/payment-method-picker';
import { pickupApi } from '@/lib/api/pickup';
import { useRouter } from 'next/navigation';
import DeliveryMethodPicker, { type DeliveryMethodValue } from '@/components/features/checkout/delivery-method-picker';

interface Props {
  params: Promise<{ cartId: string }>;
}

export default function CheckoutPage({ params }: Props) {
  const { cartId: cartIdParam } = use(params);
  const cartId = Number(cartIdParam);

  const { data: carts, isLoading: cartLoading } = useQuery({
    queryKey: ['carts'],
    queryFn: cartApi.getAll,
  });

  const cart = carts?.find((c) => c.cartId === cartId);

  const { data: locations } = useQuery({
    queryKey: ['delivery-locations', cart?.businessId],
    queryFn: () => deliveryApi.listByBusiness(cart!.businessId),
    enabled: !!cart?.businessId,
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
    queryKey: ['pickup-locations', cart?.businessId],
    queryFn: () => pickupApi.forBusiness(cart!.businessId),
    enabled: !!cart?.businessId,
  });
  const [stationId, setStationId] = useState<number | null>(null);
  // Bought from an event's market: collecting at the event is offered first.
  const [choseEvent, setChoseEvent] = useState<boolean | null>(null);
  const [chosenDay, setChosenDay] = useState<string | null>(null);
  const collect = eventCollectState(cart?.event, orderType, choseEvent, chosenDay);
  const cardAvailable = cart?.acceptsPayments !== false;
  const transferAvailable = cart?.acceptsTransfers === true;
  const transferBlocked = orderType === 'DELIVERY' && delivery.mode === 'courier' ? 'Not for courier delivery: choose pickup or a delivery area' : null;
  const [chosenMethod, setMethod] = useState<PaymentMethod | null>(null);
  const method: PaymentMethod = chosenMethod ?? (cardAvailable || !transferAvailable ? 'PAYSTACK' : 'TRANSFER');
  const effectiveMethod: PaymentMethod = method === 'TRANSFER' && (!transferAvailable || transferBlocked) ? 'PAYSTACK' : method;
  const byTransfer = effectiveMethod === 'TRANSFER';
  const canPay = byTransfer ? transferAvailable && !transferBlocked : cardAvailable;
  const needsStation = orderType === 'PICKUP' && !collect.atEvent && stations.length > 0;

  // Delivery fee for the option the buyer has actually picked so far: a flat-rate zone's
  // price comes from the seller's locations, a courier rate travels on the picker's value.
  const deliveryFee =
    orderType !== 'DELIVERY'
      ? 0
      : delivery.mode === 'flat'
        ? (locations?.find((l) => l.id === delivery.locationId)?.amount ?? null)
        : (delivery.courierId ? (delivery.amount ?? null) : null);

  const feeBase = cart && deliveryFee !== null ? cart.totalCost + deliveryFee : 0;

  // The buyer pays a platform service fee (a % of the items) and the payment processor's fee
  // on top of items + delivery. Only quoted once the amount is final (pickup, or a delivery
  // option has been chosen).
  const itemsSubtotal = cart?.totalCost ?? 0;
  const { data: feeQuote, isFetching: feeLoading } = useQuery({
    queryKey: ['processing-fee', feeBase, itemsSubtotal, cart?.businessId],
    queryFn: () => paymentsApi.getProcessingFee(feeBase, itemsSubtotal, cart?.businessId),
    enabled: feeBase > 0,
    retry: false,
  });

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
        pickupLocationId: needsStation ? stationId ?? undefined : undefined,
        eventCollectDay: collect.day ?? undefined,
        paymentMethod: effectiveMethod,
      }),
    onSuccess: (result) => {
      if (result.payment_type === 'transfer') {
        router.push(`/payment/transfer?reference=${encodeURIComponent(result.reference)}`);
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
      <h1 className="text-2xl font-bold">Checkout</h1>

      {/* Order summary */}
      {cart && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Order Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <CartLinesSummary cart={cart} />
            {deliveryFee !== null && deliveryFee > 0 && (
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Delivery</span>
                <span className="font-medium">₦{deliveryFee.toLocaleString()}</span>
              </div>
            )}
            {!byTransfer && feeBase > 0 && (feeLoading || !feeQuote || feeQuote.serviceFee > 0) && (
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>
                  Service fee
                  <span className="block text-xs">Shelflyd platform fee</span>
                </span>
                {feeLoading || !feeQuote ? (
                  <Skeleton className="h-4 w-16" />
                ) : (
                  <span className="font-medium">₦{feeQuote.serviceFee.toLocaleString()}</span>
                )}
              </div>
            )}
            {!byTransfer && feeBase > 0 && (feeLoading || !feeQuote || feeQuote.processingFee > 0) && (
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>
                  Payment processing fee
                  <span className="block text-xs">Charged by our payment processor</span>
                </span>
                {feeLoading || !feeQuote ? (
                  <Skeleton className="h-4 w-16" />
                ) : (
                  <span className="font-medium">₦{feeQuote.processingFee.toLocaleString()}</span>
                )}
              </div>
            )}
            <div className="border-t pt-2 flex justify-between font-bold">
              <span>Total</span>
              <span className="text-primary">
                ₦{(!byTransfer && feeQuote && feeBase > 0 ? feeQuote.total : (feeBase > 0 ? feeBase : cart.totalCost)).toLocaleString()}
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Checkout form */}
      <form onSubmit={handleSubmit((d) => checkoutMutation.mutate(d as CheckoutFormValues))} className="space-y-6">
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
                <div className={`grid gap-3 ${collect.offered ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'}`}>
                  {[
                    ...(collect.offered && cart?.event
                      ? [{ key: 'EVENT', value: 'PICKUP', atEvent: true, label: 'At the event', icon: CalendarDays, desc: `Collect at ${cart.event.name}` }]
                      : []),
                    { key: 'PICKUP', value: 'PICKUP', atEvent: false, label: 'Pickup', icon: Store, desc: 'Collect from store' },
                    { key: 'DELIVERY', value: 'DELIVERY', atEvent: false, label: 'Delivery', icon: Truck, desc: 'Delivered to you' },
                  ].map(({ key, value, atEvent, label, icon: Icon, desc }) => {
                    const on = field.value === value && (value !== 'PICKUP' || atEvent === collect.atEvent);
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={on}
                        onClick={() => { field.onChange(value); if (value === 'PICKUP') setChoseEvent(atEvent); }}
                        className={`rounded-xl border-2 text-left transition-colors ${
                          collect.offered ? 'flex items-center gap-3 p-3 sm:block sm:p-4' : 'p-4'
                        } ${on ? 'border-primary bg-primary/5' : 'border-border hover:border-muted-foreground'}`}
                      >
                        <Icon className={`h-5 w-5 shrink-0 ${collect.offered ? 'sm:mb-2' : 'mb-2'} ${on ? 'text-primary' : 'text-muted-foreground'}`} />
                        <span className="block">
                          <span className="block font-medium text-sm">{label}</span>
                          <span className="block text-xs text-muted-foreground">{desc}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            />
            {collect.atEvent && cart?.event && (
              <div className="mt-4">
                <EventCollectPicker event={cart.event} value={collect.day} onChange={setChosenDay} />
              </div>
            )}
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
          disabled={!canPay || checkoutMutation.isPending || (!byTransfer && feeLoading) || (needsStation && !stationId) || (orderType === 'DELIVERY' && delivery.mode === 'flat' && !delivery.locationId)}
        >
          {checkoutMutation.isPending ? 'Processing...' : byTransfer ? 'Continue to bank transfer' : 'Pay Now'}
        </Button>
      </form>
    </div>
  );
}
