import { Link, useLocation, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, ArrowRight, Package, MessageCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { buildWhatsAppLink, formatINR } from '../lib/format';
import type { Order, StoreSettings } from '../types';
import { SEO } from '../components/SEO';

export function OrderConfirmationPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const location = useLocation();
  const state = location.state as {
    order?: Order;
    ownerWhatsappUrl?: string;
    whatsappAutoSent?: boolean;
  } | null;

  const order = state?.order;
  const whatsappAutoSent = state?.whatsappAutoSent;

  const { data: settingsData } = useQuery({
    queryKey: ['store-settings'],
    queryFn: () => apiFetch<{ settings: StoreSettings }>('/api/settings'),
  });

  const fallbackWhatsappUrl = buildWhatsAppLink(
    settingsData?.settings?.whatsappNumber || '919876543210',
    order
      ? `Namaste LAXMI! I have placed Order *${order.orderNumber}* for ${formatINR(order.totalAmount)} (${order.paymentMethod.toUpperCase()}). Customer: ${order.customerInfo.name}, Phone: ${order.customerInfo.phone}.`
      : `Namaste LAXMI! I have just placed Order *${orderNumber || ''}*.`
  );

  const ownerWhatsappUrl = state?.ownerWhatsappUrl || fallbackWhatsappUrl;

  return (
    <div className="min-h-screen bg-[#FAF8F3] py-20">
      <SEO title={`Order Confirmed ${orderNumber || ''}`} />

      <div className="mx-auto max-w-2xl px-4">
        <div className="rounded-[2rem] border border-[#E8E4DE] bg-white p-8 sm:p-12 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#671F32]/10 text-[#671F32]">
            <CheckCircle2 className="h-9 w-9" />
          </div>

          <span className="mt-5 inline-block text-xs uppercase tracking-[0.26em] text-[#C5A46D] font-semibold">
            Thank You for Choosing LAXMI
          </span>
          <h1 className="mt-2 font-serif-editorial text-4xl text-[#24201E]">
            Your Order is Confirmed
          </h1>
          <p className="mt-3 text-sm text-[#24201E]/75">
            Order Number:{' '}
            <span className="font-semibold text-[#671F32]">{orderNumber}</span>
          </p>

          {whatsappAutoSent && (
            <p className="mt-2 text-xs text-emerald-700 font-medium">
              Order confirmation has been automatically sent to the boutique owner&rsquo;s WhatsApp.
            </p>
          )}

          {order && (
            <div className="mt-8 rounded-2xl bg-[#FAF8F3] p-5 text-left space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#24201E]/65">Status</span>
                <span className="font-semibold text-[#671F32]">{order.orderStatus}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#24201E]/65">Payment Method</span>
                <span className="uppercase">{order.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#24201E]/65">Total Amount</span>
                <span className="font-semibold">{formatINR(order.totalAmount)}</span>
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-col gap-3">
            <a
              href={ownerWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#3F1525] px-7 py-3.5 text-xs uppercase tracking-[0.18em] font-semibold text-[#C5A46D] hover:bg-[#671F32] hover:text-white transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Send Order Confirmation to Owner on WhatsApp</span>
            </a>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to={`/track-order?orderNumber=${orderNumber}`}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#671F32] px-7 py-3.5 text-xs uppercase tracking-[0.18em] text-white"
              >
                <Package className="h-4 w-4" />
                <span>Track Order</span>
              </Link>
              <Link
                to="/shop"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-[#E8E4DE] px-7 py-3.5 text-xs uppercase tracking-[0.18em] text-[#24201E]"
              >
                <span>Continue Shopping</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
