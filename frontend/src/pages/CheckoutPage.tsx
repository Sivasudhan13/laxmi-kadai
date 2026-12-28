import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Check, ShieldCheck, ArrowRight, ArrowLeft, Truck } from 'lucide-react';
import { useStore } from '../store/useStore';
import { apiFetch } from '../lib/api';
import { formatINR } from '../lib/format';
import type { Order, StoreSettings } from '../types';
import { SEO } from '../components/SEO';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { user, token, cart, setCart, clearCart } = useStore();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [customerInfo, setCustomerInfo] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });

  const defaultAddr = user?.addresses?.find((a) => a.isDefault) || user?.addresses?.[0];
  const [shippingAddress, setShippingAddress] = useState({
    fullName: defaultAddr?.fullName || user?.name || '',
    phone: defaultAddr?.phone || user?.phone || '',
    line1: defaultAddr?.line1 || '',
    line2: defaultAddr?.line2 || '',
    city: defaultAddr?.city || '',
    state: defaultAddr?.state || '',
    pincode: defaultAddr?.pincode || '',
  });

  const { data: settingsData } = useQuery({
    queryKey: ['store-settings'],
    queryFn: () => apiFetch<{ settings: StoreSettings }>('/api/settings'),
  });

  const settings = settingsData?.settings;

  useEffect(() => {
    if (cart.length === 0) return;
    apiFetch<{ items: typeof cart }>('/api/cart/revalidate', {
      method: 'POST',
      body: JSON.stringify({
        items: cart.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          selectedColor: i.selectedColor,
          selectedSize: i.selectedSize,
        })),
        state: shippingAddress.state,
      }),
    })
      .then((res) => {
        if (res.items) setCart(res.items);
      })
      .catch(() => {});
  }, [shippingAddress.state]);

  const subtotal = cart.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const totalWeightKg =
    Math.round(
      cart.reduce((sum, i) => sum + (i.product.weightKg || 0.5) * i.quantity, 0) * 100
    ) / 100;
  const billableKg = subtotal === 0 ? 0 : Math.max(1, Math.ceil(totalWeightKg));
  const tnRate = settings?.tnShippingPerKg ?? 70;
  const otherRate = settings?.otherShippingPerKg ?? 120;
  const isTamilNadu =
    !shippingAddress.state.trim() || /tamil\s*nadu|^tn$/i.test(shippingAddress.state.trim());
  const ratePerKg = isTamilNadu ? tnRate : otherRate;
  const shippingCharge = subtotal === 0 ? 0 : billableKg * ratePerKg;
  const totalAmount = subtotal + shippingCharge;

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <SEO title="Checkout" />
        <h1 className="text-3xl font-semibold text-[#111111]">Your Bag is Empty</h1>
        <p className="mt-3 text-sm text-[#111111]/65">
          Add your favorite silk sarees or ethnic wear before proceeding to checkout.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-block rounded-lg bg-[#111111] px-8 py-3 text-xs uppercase tracking-[0.16em] text-white"
        >
          Explore Boutique
        </Link>
      </div>
    );
  }

  const handlePlaceOrder = async () => {
    setError('');
    setSubmitting(true);
    const payload = {
      items: cart.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        selectedColor: i.selectedColor,
        selectedSize: i.selectedSize,
      })),
      customerInfo,
      shippingAddress,
    };

    try {
      const res = await apiFetch<{
        order: Order;
        ownerWhatsappUrl?: string;
        whatsappAutoSent?: boolean;
      }>('/api/orders/cod', {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
      });
      clearCart();
      navigate(`/order-confirmation/${res.order.orderNumber}`, {
        state: {
          order: res.order,
          ownerWhatsappUrl: res.ownerWhatsappUrl,
          whatsappAutoSent: res.whatsappAutoSent,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order');
      setSubmitting(false);
    }
  };

  const steps = [
    { num: 1, label: 'Information' },
    { num: 2, label: 'Delivery' },
    { num: 3, label: 'Review' },
    { num: 4, label: 'Confirm' },
  ];

  return (
    <div className="min-h-screen bg-[#F6F6F6] py-12 sm:py-16">
      <SEO title="Checkout" />

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <span className="text-xs uppercase tracking-[0.2em] text-[#671F32] font-semibold">
            LAXMI Checkout
          </span>
          <h1 className="mt-1 text-3xl sm:text-4xl font-semibold text-[#111111]">
            Complete Your Order
          </h1>

          {/* Stepper */}
          <div className="mt-7 flex items-center justify-center gap-3 sm:gap-6">
            {steps.map((s) => (
              <div key={s.num} className="flex items-center gap-2">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                    step > s.num
                      ? 'bg-[#C5A46D] text-[#111111]'
                      : step === s.num
                      ? 'bg-[#111111] text-white'
                      : 'bg-[#EAEAEA] text-[#111111]/60'
                  }`}
                >
                  {step > s.num ? <Check className="h-3.5 w-3.5" /> : s.num}
                </span>
                <span
                  className={`hidden sm:inline text-xs uppercase tracking-[0.14em] ${
                    step === s.num ? 'text-[#111111] font-semibold' : 'text-[#111111]/55'
                  }`}
                >
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Steps */}
          <div className="lg:col-span-7 rounded-2xl border border-[#EAEAEA] bg-white p-6 sm:p-8 shadow-2xs">
            {error && (
              <div className="mb-6 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
                {error}
              </div>
            )}

            {step === 1 && (
              <div className="space-y-5">
                <h2 className="text-xl font-semibold text-[#111111]">
                  Step 1: Customer Information
                </h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-[0.14em] text-[#111111]/65 mb-1.5">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerInfo.name}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                      className="w-full rounded-xl border border-[#EAEAEA] px-4 py-3 text-sm focus:border-[#671F32] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-[0.14em] text-[#111111]/65 mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={customerInfo.email}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, email: e.target.value })}
                      className="w-full rounded-xl border border-[#EAEAEA] px-4 py-3 text-sm focus:border-[#671F32] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-[0.14em] text-[#111111]/65 mb-1.5">
                      Mobile / WhatsApp Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerInfo.phone}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })}
                      className="w-full rounded-xl border border-[#EAEAEA] px-4 py-3 text-sm focus:border-[#671F32] focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (!customerInfo.name || !customerInfo.email || !customerInfo.phone) {
                      setError('Please complete all customer information fields.');
                      return;
                    }
                    setError('');
                    if (!shippingAddress.fullName) {
                      setShippingAddress((a) => ({
                        ...a,
                        fullName: customerInfo.name,
                        phone: customerInfo.phone,
                      }));
                    }
                    setStep(2);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#111111] px-8 py-3.5 text-xs uppercase tracking-[0.16em] text-white hover:bg-[#671F32] transition-colors"
                >
                  <span>Continue to Delivery</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <h2 className="text-xl font-semibold text-[#111111]">
                  Step 2: Delivery Address
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    placeholder="Recipient Name *"
                    value={shippingAddress.fullName}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, fullName: e.target.value })
                    }
                    className="rounded-xl border border-[#EAEAEA] px-4 py-3 text-sm"
                  />
                  <input
                    placeholder="Delivery Phone *"
                    value={shippingAddress.phone}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, phone: e.target.value })
                    }
                    className="rounded-xl border border-[#EAEAEA] px-4 py-3 text-sm"
                  />
                  <input
                    placeholder="Address Line 1 *"
                    value={shippingAddress.line1}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, line1: e.target.value })
                    }
                    className="sm:col-span-2 rounded-xl border border-[#EAEAEA] px-4 py-3 text-sm"
                  />
                  <input
                    placeholder="Landmark / Apartment (Optional)"
                    value={shippingAddress.line2}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, line2: e.target.value })
                    }
                    className="sm:col-span-2 rounded-xl border border-[#EAEAEA] px-4 py-3 text-sm"
                  />
                  <input
                    placeholder="City *"
                    value={shippingAddress.city}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, city: e.target.value })
                    }
                    className="rounded-xl border border-[#EAEAEA] px-4 py-3 text-sm"
                  />
                  <input
                    placeholder="State *"
                    value={shippingAddress.state}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, state: e.target.value })
                    }
                    className="rounded-xl border border-[#EAEAEA] px-4 py-3 text-sm"
                  />
                  <input
                    placeholder="PIN Code *"
                    value={shippingAddress.pincode}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, pincode: e.target.value })
                    }
                    className="rounded-xl border border-[#EAEAEA] px-4 py-3 text-sm"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#EAEAEA] px-6 py-3 text-xs uppercase tracking-[0.14em]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Back
                  </button>
                  <button
                    onClick={() => {
                      if (
                        !shippingAddress.line1 ||
                        !shippingAddress.city ||
                        !shippingAddress.state ||
                        !shippingAddress.pincode
                      ) {
                        setError('Please enter complete delivery address.');
                        return;
                      }
                      setError('');
                      setStep(3);
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#111111] px-8 py-3 text-xs uppercase tracking-[0.16em] text-white hover:bg-[#671F32]"
                  >
                    <span>Review Order</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <h2 className="text-xl font-semibold text-[#111111]">Step 3: Order Summary</h2>
                <div className="rounded-xl bg-[#F6F6F6] p-4 text-sm space-y-1">
                  <p className="font-semibold text-[#111111]">{shippingAddress.fullName}</p>
                  <p className="text-[#111111]/75">
                    {shippingAddress.line1}
                    {shippingAddress.line2 ? `, ${shippingAddress.line2}` : ''},{' '}
                    {shippingAddress.city}, {shippingAddress.state} - {shippingAddress.pincode}
                  </p>
                  <p className="text-[#111111]/75">Phone: {shippingAddress.phone}</p>
                </div>

                <div className="divide-y divide-[#EAEAEA]">
                  {cart.map((i) => (
                    <div
                      key={`${i.productId}-${i.selectedColor}-${i.selectedSize}`}
                      className="py-3 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={i.product.image}
                          alt={i.product.name}
                          className="h-16 w-12 rounded-lg object-cover"
                        />
                        <div>
                          <p className="text-sm font-medium">{i.product.name}</p>
                          <p className="text-xs text-[#111111]/60">
                            Qty: {i.quantity} {i.selectedColor ? `• ${i.selectedColor}` : ''}{' '}
                            {i.selectedSize ? `• ${i.selectedSize}` : ''}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold">
                        {formatINR(i.product.price * i.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#EAEAEA] px-6 py-3 text-xs uppercase tracking-[0.14em]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Back
                  </button>
                  <button
                    onClick={() => setStep(4)}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#111111] px-8 py-3 text-xs uppercase tracking-[0.16em] text-white hover:bg-[#671F32]"
                  >
                    <span>Continue to Confirm</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-5">
                <h2 className="text-xl font-semibold text-[#111111]">
                  Step 4: Confirm Cash on Delivery Order
                </h2>

                <div className="flex items-start gap-3 rounded-xl border-2 border-[#671F32] bg-[#FAF8F3] p-4">
                  <Truck className="h-5 w-5 text-[#671F32] mt-0.5 shrink-0" />
                  <div>
                    <div className="font-semibold text-sm text-[#111111]">
                      Cash on Delivery (COD) / Pay on Delivery
                    </div>
                    <p className="text-xs text-[#111111]/70 mt-1">
                      Pay in cash or UPI upon doorstep delivery. After placing your order, you can
                      also send the order confirmation directly to our boutique WhatsApp.
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#EAEAEA] px-6 py-3.5 text-xs uppercase tracking-[0.14em]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Back
                  </button>
                  <button
                    onClick={handlePlaceOrder}
                    disabled={submitting}
                    className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-[#671F32] py-3.5 text-xs uppercase tracking-[0.16em] font-semibold text-white hover:bg-[#111111] disabled:opacity-50 transition-colors"
                  >
                    <span>
                      {submitting
                        ? 'Placing Order...'
                        : `Place Order — ${formatINR(totalAmount)} (COD)`}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Summary Card */}
          <div className="lg:col-span-5 h-fit rounded-2xl border border-[#EAEAEA] bg-white p-6 sm:p-8 space-y-5 shadow-2xs">
            <h3 className="text-lg font-semibold text-[#111111]">Order Summary</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-[#111111]/75">
                <span>Items ({cart.reduce((s, i) => s + i.quantity, 0)})</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#111111]/75">
                <div>
                  <div>Shipping ({billableKg} kg × {formatINR(ratePerKg)}/kg)</div>
                  <div className="text-[11px] text-[#111111]/55">
                    {isTamilNadu ? 'Tamil Nadu Rate (₹70/kg)' : 'Other States Rate (₹120/kg)'} · Total weight {totalWeightKg} kg
                  </div>
                </div>
                <span className="shrink-0">{formatINR(shippingCharge)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#EAEAEA] text-lg font-semibold text-[#111111]">
                <span>Total</span>
                <span>{formatINR(totalAmount)}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#111111]/70 pt-2">
              <ShieldCheck className="h-4 w-4 text-[#671F32] shrink-0" />
              <span>100% authentic weaves • Pay safely on delivery.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
