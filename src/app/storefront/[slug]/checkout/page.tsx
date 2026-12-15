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
import { Skeleton } from '@/components/ui/skeleton';
import { CartLinesSummary } from '@/components/features/orders/set-summary';
import { toast } from 'sonner';
import { getApiError } from '@/lib/utils';
import { Truck, Store, ArrowLeft, CalendarDays } from 'lucide-react';
import EventCollectPicker, { eventCollectState } from '@/components/features/checkout/event-collect-picker';
import Link from 'next/link';
import DeliveryMethodPicker, { type DeliveryMethodValue } from '@/components/features/checkout/delivery-method-picker';
import PickupStationPicker from '@/components/features/checkout/pickup-station-picker';
import PaymentMethodPicker, { type PaymentMethod } from '@/components/features/checkout/payment-method-picker';
import { pickupApi } from '@/lib/api/pickup';
import { useRouter } from 'next/navigation';
import { localStorePath } from '@/lib/storefront/url';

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
  const canPay = effectiveMethod === 'TRANSFER' ? transferAvailable && !transferBlocked : cardAvailable;
  const needsStation = orderType === 'PICKUP' && !collect.atEvent && stations.length > 0;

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
        router.push(localStorePath(slug, `/storefront/${slug}/payment/transfer?reference=${encodeURIComponent(result.reference)}`));
        return;
      }
      toast.success('Redirecting to payment...');
      window.location.href = result.url;
    },
    onError: (error) => toast.error(getApiError(error, 'Checkout failed. Please try again.')),
  });

  const deliveryFee =
    orderType === 'DELIVERY' && delivery.mode === 'flat'
      ? (locations?.find((l) => l.id === delivery.locationId)?.amount ?? 0)
      : orderType === 'DELIVERY' && delivery.mode === 'courier' && delivery.courierId
        ? (delivery.amount ?? 0)
        : 0;

  if (cartLoading) {
    return (
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="h-96 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
      <Link href="/cart" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to cart
      </Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Checkout</h1>

      <form onSubmit={handleSubmit((d) => checkoutMutation.mutate(d))} className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6">
        <div className="space-y-5">
          <Panel title="Pickup or delivery">
            <Controller
              name="orderType"
              control={control}
              render={({ field }) => (
                <div className={`grid gap-3 ${collect.offered ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'}`}>
                  {[
                    ...(collect.offered && cart?.event
                      ? [{ key: 'EVENT', value: 'PICKUP', atEvent: true, label: 'At the event', icon: CalendarDays, desc: `Collect at ${cart.event.name}` }]
                      : []),
                    { key: 'PICKUP', value: 'PICKUP', atEvent: false, label: 'Pickup', icon: Store, desc: stations.length > 0 ? 'Collect from a pickup point' : 'Collect from the store' },
                    { key: 'DELIVERY', value: 'DELIVERY', atEvent: false, label: 'Delivery', icon: Truck, desc: 'Brought to you' },
                  ].map(({ key, value, atEvent, label, icon: Icon, desc }) => {
                    const on = field.value === value && (value !== 'PICKUP' || atEvent === collect.atEvent);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => { field.onChange(value); if (value === 'PICKUP') setChoseEvent(atEvent); }}
                        aria-pressed={on}
                        className={`flex items-center gap-3 rounded-xl border-2 p-3.5 text-left transition-colors ${
                          on ? 'border-[color:var(--sf-accent,var(--primary))] bg-[color:var(--sf-accent-soft,#f1f5f9)]' : 'border-border hover:border-muted-foreground'
                        }`}
                      >
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${on ? 'bg-[color:var(--sf-accent,var(--primary))] text-[color:var(--sf-accent-fg,var(--primary-foreground))]' : 'bg-muted text-muted-foreground'}`}>
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span>
                          <span className="block text-sm font-semibold">{label}</span>
                          <span className="block text-xs text-muted-foreground">{desc}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            />
            {collect.atEvent && cart?.event && (
              <div className="mt-5">
                <EventCollectPicker event={cart.event} value={collect.day} onChange={setChosenDay} />
              </div>
            )}
            {needsStation && (
              <div className="mt-5">
                <PickupStationPicker stations={stations} value={stationId} onChange={setStationId} />
              </div>
            )}
            {orderType === 'DELIVERY' && (
              <div className="mt-5">
                <DeliveryMethodPicker cartId={cartId} locations={locations} value={delivery} onChange={setDelivery} />
              </div>
            )}
          </Panel>

          {(transferAvailable || cardAvailable) && (
            <Panel title="Payment">
              <PaymentMethodPicker value={effectiveMethod} onChange={setMethod} cardAvailable={cardAvailable}
                transferAvailable={transferAvailable} transferBlockedReason={transferBlocked} />
            </Panel>
          )}
        </div>

        <aside className="space-y-4 rounded-2xl border border-border/70 bg-card p-5 sm:p-6 lg:sticky lg:top-24">
          <h2 className="text-xl font-semibold">Your order</h2>
          {cart && (
            <div className="space-y-2 text-sm">
              <CartLinesSummary cart={cart} />
              <div className="flex justify-between border-t border-border/70 pt-3 text-muted-foreground">
                <span>Items</span>
                <span className="tabular-nums">₦{cart.totalCost.toLocaleString()}</span>
              </div>
              {deliveryFee > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <span>Delivery</span>
                  <span className="tabular-nums">₦{deliveryFee.toLocaleString()}</span>
                </div>
              )}
              <div className="flex items-baseline justify-between border-t border-border/70 pt-3">
                <span className="text-base font-semibold">To pay</span>
                <span className="text-2xl font-bold tabular-nums">₦{(cart.totalCost + deliveryFee).toLocaleString()}</span>
              </div>
              {effectiveMethod === 'PAYSTACK' && <p className="text-xs text-muted-foreground">Service and payment fees are added on the next page.</p>}
            </div>
          )}

          {!cardAvailable && !transferAvailable && (
            <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900">
              This store isn&apos;t taking payments yet. You can still look around and check back soon.
            </p>
          )}

          <Button
            type="submit"
            size="lg"
            className="h-12 w-full rounded-xl bg-[color:var(--sf-accent,var(--primary))] text-[color:var(--sf-accent-fg,var(--primary-foreground))] hover:opacity-90"
            disabled={!canPay || checkoutMutation.isPending || (needsStation && !stationId) || (orderType === 'DELIVERY' && delivery.mode === 'flat' && !delivery.locationId)}
          >
            {checkoutMutation.isPending ? 'Processing…' : effectiveMethod === 'TRANSFER' ? 'Continue to bank transfer' : 'Pay now'}
          </Button>
          {needsStation && !stationId && <p className="text-center text-xs text-muted-foreground">Choose a pickup point to continue.</p>}
        </aside>
      </form>
    </div>
  );
}

/** One step of the checkout, as a simple card with a heading. */
function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border/70 bg-card p-5 sm:p-6">
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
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
