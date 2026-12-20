import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Check, Lock, ShieldCheck, ArrowRight, ArrowLeft } from 'lucide-react';
import { useStore } from '../store/useStore';
import { apiFetch } from '../lib/api';
import { formatINR } from '../lib/format';
import type { Order, StoreSettings } from '../types';
import { SEO } from '../components/SEO';

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open: () => void };
  }
}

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

  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>('cod');

  const { data: settingsData } = useQuery({
    queryKey: ['store-settings'],
    queryFn: () => apiFetch<{ settings: StoreSettings }>('/api/settings'),
  });

  const settings = settingsData?.settings;

  useEffect(() => {
    if (settings?.razorpayEnabled) {
      setPaymentMethod('razorpay');
    } else if (settings?.codEnabled) {
      setPaymentMethod('cod');
    }
  }, [settings?.razorpayEnabled, settings?.codEnabled]);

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
      }),
    })
      .then((res) => {
        if (res.items) setCart(res.items);
      })
      .catch(() => {});
  }, []);

  const subtotal = cart.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const freeThreshold = settings?.freeShippingThreshold ?? 2999;
  const standardCharge = settings?.standardShippingCharge ?? 149;
  const shippingCharge = subtotal === 0 || subtotal >= freeThreshold ? 0 : standardCharge;
  const totalAmount = subtotal + shippingCharge;

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <SEO title="Checkout" />
        <h1 className="font-serif-editorial text-4xl text-[#24201E]">Your Bag is Empty</h1>
        <p className="mt-3 text-sm text-[#24201E]/70">
          Add your favorite silk sarees or ethnic wear before proceeding to checkout.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-block rounded-full bg-[#671F32] px-8 py-3 text-xs uppercase tracking-[0.18em] text-white"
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
      if (paymentMethod === 'cod') {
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
        return;
      }

      // Razorpay server-side order creation
      const rpInit = await apiFetch<{
        orderId: string;
        orderNumber: string;
        razorpayOrderId: string;
        amount: number;
        currency: string;
        keyId: string;
      }>('/api/orders/razorpay/create-order', {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
      });

      if (!window.Razorpay) {
        throw new Error('Razorpay SDK failed to load. Please refresh or choose Cash on Delivery.');
      }

      const rzp = new window.Razorpay({
        key: rpInit.keyId,
        amount: rpInit.amount,
        currency: rpInit.currency,
        name: 'LAXMI Silks & Readymades',
        description: `Order ${rpInit.orderNumber}`,
        order_id: rpInit.razorpayOrderId,
        prefill: {
          name: customerInfo.name,
          email: customerInfo.email,
          contact: customerInfo.phone,
        },
        theme: { color: '#671F32' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await apiFetch<{
              order: Order;
              ownerWhatsappUrl?: string;
              whatsappAutoSent?: boolean;
            }>('/api/orders/razorpay/verify', {
              method: 'POST',
              token,
              body: JSON.stringify({
                orderId: rpInit.orderId,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            clearCart();
            navigate(`/order-confirmation/${verifyRes.order.orderNumber}`, {
              state: {
                order: verifyRes.order,
                ownerWhatsappUrl: verifyRes.ownerWhatsappUrl,
                whatsappAutoSent: verifyRes.whatsappAutoSent,
              },
            });
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Payment verification failed');
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => setSubmitting(false),
        },
      });
      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order');
      setSubmitting(false);
    }
  };

  const steps = [
    { num: 1, label: 'Information' },
    { num: 2, label: 'Delivery' },
    { num: 3, label: 'Review' },
    { num: 4, label: 'Payment' },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F3] py-12 sm:py-16">
      <SEO title="Secure Checkout" />

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
            LAXMI Concierge Checkout
          </span>
          <h1 className="mt-2 font-serif-editorial text-4xl text-[#24201E]">Complete Your Order</h1>

          {/* Stepper */}
          <div className="mt-8 flex items-center justify-center gap-3 sm:gap-6">
            {steps.map((s) => (
              <div key={s.num} className="flex items-center gap-2">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                    step > s.num
                      ? 'bg-[#C5A46D] text-[#24201E]'
                      : step === s.num
                      ? 'bg-[#671F32] text-white'
                      : 'bg-[#E8E4DE] text-[#24201E]/60'
                  }`}
                >
                  {step > s.num ? <Check className="h-3.5 w-3.5" /> : s.num}
                </span>
                <span
                  className={`hidden sm:inline text-xs uppercase tracking-[0.16em] ${
                    step === s.num ? 'text-[#671F32] font-semibold' : 'text-[#24201E]/55'
                  }`}
                >
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Main Steps */}
          <div className="lg:col-span-7 rounded-3xl border border-[#E8E4DE] bg-white p-6 sm:p-8 shadow-xs">
            {error && (
              <div className="mb-6 rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
                {error}
              </div>
            )}

            {step === 1 && (
              <div className="space-y-5">
                <h2 className="font-serif-editorial text-2xl text-[#24201E]">
                  Step 1: Customer Information
                </h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-[0.16em] text-[#24201E]/65 mb-1.5">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerInfo.name}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                      className="w-full rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm focus:border-[#671F32] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-[0.16em] text-[#24201E]/65 mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={customerInfo.email}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, email: e.target.value })}
                      className="w-full rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm focus:border-[#671F32] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-[0.16em] text-[#24201E]/65 mb-1.5">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerInfo.phone}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })}
                      className="w-full rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm focus:border-[#671F32] focus:outline-none"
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
                  className="inline-flex items-center gap-2 rounded-full bg-[#671F32] px-8 py-3.5 text-xs uppercase tracking-[0.2em] text-white"
                >
                  <span>Continue to Delivery</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <h2 className="font-serif-editorial text-2xl text-[#24201E]">
                  Step 2: Delivery Address
                </h2>

                {user?.addresses && user.addresses.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {user.addresses.map((addr) => (
                      <button
                        key={addr._id}
                        type="button"
                        onClick={() =>
                          setShippingAddress({
                            fullName: addr.fullName,
                            phone: addr.phone,
                            line1: addr.line1,
                            line2: addr.line2 || '',
                            city: addr.city,
                            state: addr.state,
                            pincode: addr.pincode,
                          })
                        }
                        className="rounded-full border border-[#C5A46D] px-3.5 py-1.5 text-xs text-[#671F32] hover:bg-[#F1ECE3]"
                      >
                        Use {addr.label}: {addr.city}
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    placeholder="Recipient Name *"
                    value={shippingAddress.fullName}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, fullName: e.target.value })
                    }
                    className="rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
                  />
                  <input
                    placeholder="Delivery Phone *"
                    value={shippingAddress.phone}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, phone: e.target.value })
                    }
                    className="rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
                  />
                  <input
                    placeholder="Address Line 1 *"
                    value={shippingAddress.line1}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, line1: e.target.value })
                    }
                    className="sm:col-span-2 rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
                  />
                  <input
                    placeholder="Landmark / Apartment (Optional)"
                    value={shippingAddress.line2}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, line2: e.target.value })
                    }
                    className="sm:col-span-2 rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
                  />
                  <input
                    placeholder="City *"
                    value={shippingAddress.city}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, city: e.target.value })
                    }
                    className="rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
                  />
                  <input
                    placeholder="State *"
                    value={shippingAddress.state}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, state: e.target.value })
                    }
                    className="rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
                  />
                  <input
                    placeholder="PIN Code *"
                    value={shippingAddress.pincode}
                    onChange={(e) =>
                      setShippingAddress({ ...shippingAddress, pincode: e.target.value })
                    }
                    className="rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E4DE] px-6 py-3 text-xs uppercase tracking-[0.16em]"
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
                    className="inline-flex items-center gap-2 rounded-full bg-[#671F32] px-8 py-3 text-xs uppercase tracking-[0.2em] text-white"
                  >
                    <span>Review Order</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <h2 className="font-serif-editorial text-2xl text-[#24201E]">
                  Step 3: Order Summary
                </h2>
                <div className="rounded-2xl bg-[#FAF8F3] p-4 text-sm space-y-1">
                  <p className="font-semibold text-[#24201E]">{shippingAddress.fullName}</p>
                  <p className="text-[#24201E]/75">
                    {shippingAddress.line1}
                    {shippingAddress.line2 ? `, ${shippingAddress.line2}` : ''},{' '}
                    {shippingAddress.city}, {shippingAddress.state} - {shippingAddress.pincode}
                  </p>
                  <p className="text-[#24201E]/75">Phone: {shippingAddress.phone}</p>
                </div>

                <div className="divide-y divide-[#E8E4DE]">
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
                          <p className="font-serif-editorial text-base">{i.product.name}</p>
                          <p className="text-xs text-[#24201E]/60">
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
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E4DE] px-6 py-3 text-xs uppercase tracking-[0.16em]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Back
                  </button>
                  <button
                    onClick={() => setStep(4)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#671F32] px-8 py-3 text-xs uppercase tracking-[0.2em] text-white"
                  >
                    <span>Proceed to Payment</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-5">
                <h2 className="font-serif-editorial text-2xl text-[#24201E]">
                  Step 4: Select Payment Method
                </h2>

                <div className="space-y-3">
                  <label
                    className={`flex items-start gap-3 rounded-2xl border p-4 cursor-pointer transition-colors ${
                      paymentMethod === 'razorpay'
                        ? 'border-[#671F32] bg-[#FAF8F3]'
                        : 'border-[#E8E4DE]'
                    } ${!settings?.razorpayEnabled ? 'opacity-60' : ''}`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      disabled={!settings?.razorpayEnabled}
                      checked={paymentMethod === 'razorpay'}
                      onChange={() => setPaymentMethod('razorpay')}
                      className="mt-1 accent-[#671F32]"
                    />
                    <div>
                      <div className="font-semibold text-sm">
                        Razorpay Secure Online Payment (UPI, Cards, NetBanking)
                      </div>
                      <p className="text-xs text-[#24201E]/65 mt-0.5">
                        {settings?.razorpayEnabled
                          ? 'Server-verified encrypted checkout powered by Razorpay.'
                          : 'Configure RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in backend .env to enable.'}
                      </p>
                    </div>
                  </label>

                  {settings?.codEnabled !== false && (
                    <label
                      className={`flex items-start gap-3 rounded-2xl border p-4 cursor-pointer transition-colors ${
                        paymentMethod === 'cod'
                          ? 'border-[#671F32] bg-[#FAF8F3]'
                          : 'border-[#E8E4DE]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        checked={paymentMethod === 'cod'}
                        onChange={() => setPaymentMethod('cod')}
                        className="mt-1 accent-[#671F32]"
                      />
                      <div>
                        <div className="font-semibold text-sm">Cash on Delivery (COD)</div>
                        <p className="text-xs text-[#24201E]/65 mt-0.5">
                          Pay in cash or UPI upon doorstep delivery.
                        </p>
                      </div>
                    </label>
                  )}
                </div>

                <div className="flex gap-3 pt-3">
                  <button
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E4DE] px-6 py-3.5 text-xs uppercase tracking-[0.16em]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Back
                  </button>
                  <button
                    onClick={handlePlaceOrder}
                    disabled={submitting}
                    className="flex-1 flex items-center justify-center gap-2 rounded-full bg-[#671F32] py-3.5 text-xs uppercase tracking-[0.2em] font-semibold text-white hover:bg-[#3F1525] disabled:opacity-50"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>
                      {submitting
                        ? 'Processing...'
                        : paymentMethod === 'razorpay'
                        ? `Pay ${formatINR(totalAmount)}`
                        : `Place Order (${formatINR(totalAmount)})`}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Summary Card */}
          <div className="lg:col-span-5 h-fit rounded-3xl border border-[#E8E4DE] bg-[#F1ECE3]/75 p-6 sm:p-8 space-y-5">
            <h3 className="font-serif-editorial text-2xl text-[#24201E]">Bag Summary</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-[#24201E]/75">
                <span>Items ({cart.reduce((s, i) => s + i.quantity, 0)})</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#24201E]/75">
                <span>Insured Shipping</span>
                <span>{shippingCharge === 0 ? 'Complimentary' : formatINR(shippingCharge)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#E8E4DE] text-lg font-semibold text-[#24201E]">
                <span>Total</span>
                <span>{formatINR(totalAmount)}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#24201E]/70 pt-2">
              <ShieldCheck className="h-4 w-4 text-[#671F32] shrink-0" />
              <span>100% authentic weaves &amp; encrypted server-validated checkout.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
