import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Minus, Plus, Trash2, ShoppingBag, ArrowRight, MessageCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useStore } from '../store/useStore';
import { apiFetch } from '../lib/api';
import { buildWhatsAppLink, formatINR } from '../lib/format';
import type { StoreSettings } from '../types';

export function CartDrawer() {
  const navigate = useNavigate();
  const { cart, isCartOpen, setCartOpen, updateCartQuantity, removeFromCart, setCart } = useStore();

  const { data: settingsData } = useQuery({
    queryKey: ['store-settings'],
    queryFn: () => apiFetch<{ settings: StoreSettings }>('/api/settings'),
  });

  const freeThreshold = settingsData?.settings?.freeShippingThreshold ?? 2999;
  const standardShipping = settingsData?.settings?.standardShippingCharge ?? 149;

  useEffect(() => {
    if (!isCartOpen || cart.length === 0) return;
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
  }, [isCartOpen]);

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const shipping = subtotal === 0 || subtotal >= freeThreshold ? 0 : standardShipping;
  const total = subtotal + shipping;
  const remainingForFree = Math.max(0, freeThreshold - subtotal);
  const progressPct = Math.min(100, (subtotal / freeThreshold) * 100);

  const cartWhatsappMessage = [
    '*SHOPPING BAG INQUIRY — LAXMI Silks & Readymades*',
    '',
    ...cart.map((item, idx) => {
      const variant = [item.selectedColor, item.selectedSize].filter(Boolean).join(' / ');
      return `${idx + 1}. ${item.product.name}${variant ? ` (${variant})` : ''} × ${item.quantity} — ${formatINR(item.product.price * item.quantity)}`;
    }),
    '',
    `Subtotal: ${formatINR(subtotal)}`,
    `Shipping: ${shipping === 0 ? 'Complimentary' : formatINR(shipping)}`,
    `*Estimated Total: ${formatINR(total)}*`,
  ].join('\n');

  const ownerWhatsappUrl = buildWhatsAppLink(
    settingsData?.settings?.whatsappNumber || '919876543210',
    cartWhatsappMessage
  );

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed top-0 right-0 bottom-0 z-50 flex w-full max-w-md flex-col bg-[#FAF8F3] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E8E4DE] px-6 py-5">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#671F32]" />
                <h2 className="font-serif-editorial text-2xl text-[#24201E]">Your Shopping Bag</h2>
              </div>
              <button
                onClick={() => setCartOpen(false)}
                aria-label="Close bag"
                className="rounded-full p-2 text-[#24201E]/70 hover:bg-[#F1ECE3] hover:text-[#24201E]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Free Shipping Progress */}
            {cart.length > 0 && (
              <div className="bg-[#F1ECE3] px-6 py-3 border-b border-[#E8E4DE]">
                <p className="text-xs text-[#24201E]/80">
                  {remainingForFree === 0
                    ? 'You have unlocked complimentary insured shipping.'
                    : `Add ${formatINR(remainingForFree)} more for complimentary shipping.`}
                </p>
                <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#E8E4DE]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progressPct}%` }}
                    className="h-full bg-[#671F32]"
                  />
                </div>
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-12">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F1ECE3] text-[#671F32]">
                    <ShoppingBag className="h-7 w-7" />
                  </div>
                  <h3 className="mt-4 font-serif-editorial text-2xl text-[#24201E]">
                    Your bag is empty
                  </h3>
                  <p className="mt-2 text-sm text-[#24201E]/65 max-w-xs">
                    Explore our curated silk sarees, handloom weaves, and festive ensembles.
                  </p>
                  <Link
                    to="/shop"
                    onClick={() => setCartOpen(false)}
                    className="mt-6 rounded-full bg-[#671F32] px-7 py-3 text-xs uppercase tracking-[0.18em] text-white hover:bg-[#3F1525] transition-colors"
                  >
                    Explore Collection
                  </Link>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={`${item.productId}-${item.selectedColor}-${item.selectedSize}`}
                    className="flex gap-4 pb-5 border-b border-[#E8E4DE]"
                  >
                    <Link
                      to={`/product/${item.product.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F1ECE3]"
                    >
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/product/${item.product.slug}`}
                            onClick={() => setCartOpen(false)}
                            className="font-serif-editorial text-base leading-snug text-[#24201E] hover:text-[#671F32]"
                          >
                            {item.product.name}
                          </Link>
                          <button
                            onClick={() =>
                              removeFromCart(item.productId, item.selectedColor, item.selectedSize)
                            }
                            aria-label="Remove item"
                            className="text-[#24201E]/40 hover:text-[#671F32] p-1"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-[#24201E]/60">
                          {item.selectedColor && <span>Colour: {item.selectedColor}</span>}
                          {item.selectedSize && <span>Size: {item.selectedSize}</span>}
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-full border border-[#E8E4DE] bg-white">
                          <button
                            onClick={() =>
                              updateCartQuantity(
                                item.productId,
                                item.selectedColor,
                                item.selectedSize,
                                item.quantity - 1
                              )
                            }
                            aria-label="Decrease quantity"
                            className="p-1.5 text-[#24201E]/70 hover:text-[#671F32]"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="px-2.5 text-xs font-medium">{item.quantity}</span>
                          <button
                            onClick={() =>
                              updateCartQuantity(
                                item.productId,
                                item.selectedColor,
                                item.selectedSize,
                                item.quantity + 1
                              )
                            }
                            aria-label="Increase quantity"
                            className="p-1.5 text-[#24201E]/70 hover:text-[#671F32]"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <span className="text-sm font-semibold text-[#24201E]">
                          {formatINR(item.product.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Summary */}
            {cart.length > 0 && (
              <div className="border-t border-[#E8E4DE] bg-[#F1ECE3]/70 px-6 py-5 space-y-4">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#24201E]/75">
                    <span>Subtotal</span>
                    <span>{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#24201E]/75">
                    <span>Shipping</span>
                    <span>{shipping === 0 ? 'Complimentary' : formatINR(shipping)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#E8E4DE] text-base font-semibold text-[#24201E]">
                    <span>Total</span>
                    <span>{formatINR(total)}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5">
                  <button
                    onClick={() => {
                      setCartOpen(false);
                      navigate('/checkout');
                    }}
                    className="flex items-center justify-center gap-2 w-full rounded-full bg-[#671F32] py-3.5 text-xs uppercase tracking-[0.2em] font-medium text-white hover:bg-[#3F1525] transition-colors"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <a
                    href={ownerWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full rounded-full border border-[#671F32]/40 bg-white py-2.5 text-xs uppercase tracking-[0.16em] font-medium text-[#671F32] hover:bg-[#F1ECE3] transition-colors"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Send Bag to Owner on WhatsApp</span>
                  </a>
                  <button
                    onClick={() => setCartOpen(false)}
                    className="w-full rounded-full border border-[#24201E]/20 py-2.5 text-xs uppercase tracking-[0.18em] text-[#24201E] hover:bg-white transition-colors"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
