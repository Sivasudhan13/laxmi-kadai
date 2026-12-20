import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatINR } from '../lib/format';
import { useStore } from '../store/useStore';
import type { Order } from '../types';
import { OrderTimeline } from './AccountPage';
import { SEO } from '../components/SEO';

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const { token } = useStore();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('orderNumber') || '');
  const [email, setEmail] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const qs = email ? `?email=${encodeURIComponent(email)}` : '';
      const res = await apiFetch<{ order: Order }>(
        `/api/orders/track/${encodeURIComponent(orderNumber.trim())}${qs}`,
        { token }
      );
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'Order not found');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] bg-[#FAF8F3] py-16 px-4">
      <SEO title="Track Your Order" />
      <div className="mx-auto max-w-3xl">
        <div className="text-center mb-10">
          <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
            Order Concierge
          </span>
          <h1 className="mt-2 font-serif-editorial text-4xl text-[#24201E]">Track Your Order</h1>
        </div>

        <form
          onSubmit={handleTrack}
          className="rounded-3xl border border-[#E8E4DE] bg-white p-6 sm:p-8 shadow-xs space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              required
              placeholder="Order Number (e.g. LXM-261220-ABC123)"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              className="rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
            />
            <input
              type="email"
              placeholder="Order Email (required if guest)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-xl border border-[#E8E4DE] px-4 py-3 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full bg-[#671F32] px-8 py-3 text-xs uppercase tracking-[0.2em] text-white"
          >
            <Search className="h-4 w-4" />
            <span>{loading ? 'Locating...' : 'Track Order'}</span>
          </button>
          {error && <p className="text-xs text-red-700">{error}</p>}
        </form>

        {order && (
          <div className="mt-8 rounded-3xl border border-[#E8E4DE] bg-white p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E4DE] pb-4">
              <div>
                <div className="text-xs uppercase tracking-[0.18em] text-[#671F32]">
                  {order.orderNumber}
                </div>
                <div className="text-xs text-[#24201E]/60 mt-1">
                  Placed on {new Date(order.createdAt).toLocaleDateString('en-IN')}
                </div>
              </div>
              <div className="text-lg font-semibold">{formatINR(order.totalAmount)}</div>
            </div>

            <OrderTimeline status={order.orderStatus} />

            {order.trackingNumber && (
              <div className="rounded-xl bg-[#FAF8F3] p-4 text-xs">
                Courier: <strong>{order.courierName || 'Express Partner'}</strong> • Tracking ID:{' '}
                <strong>{order.trackingNumber}</strong>
              </div>
            )}

            <div className="space-y-2 border-t border-[#E8E4DE] pt-4">
              <h3 className="text-xs uppercase tracking-[0.18em] text-[#24201E]/60">
                Status Updates
              </h3>
              {order.statusHistory?.map((h, i) => (
                <div key={i} className="flex justify-between text-xs text-[#24201E]/80">
                  <span>
                    <strong>{h.status}</strong> — {h.note}
                  </span>
                  <span className="text-[#24201E]/50">
                    {new Date(h.updatedAt).toLocaleDateString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
