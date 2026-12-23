import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import type { StoreSettings } from '../types';

export function AnnouncementBar() {
  const { data } = useQuery({
    queryKey: ['store-settings'],
    queryFn: () => apiFetch<{ settings: StoreSettings }>('/api/settings'),
    staleTime: 1000 * 60 * 5,
  });

  const messages = data?.settings?.announcementMessages?.length
    ? data.settings.announcementMessages
    : [
        'Welcome to LAXMI Silks & Readymades',
        'Free Shipping Above ₹2,999',
        'New Silk & Festive Arrivals Live',
        'Cash on Delivery Available',
      ];

  const items = [...messages, ...messages];

  return (
    <div className="relative z-50 overflow-hidden bg-[#111111] text-white py-2">
      <div className="animate-marquee flex items-center gap-8 whitespace-nowrap text-[11px] uppercase tracking-[0.18em] font-medium">
        {items.map((msg, idx) => (
          <span key={idx} className="inline-flex items-center gap-6">
            <span className="text-[#C5A46D]">✦</span>
            <span>{msg}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
