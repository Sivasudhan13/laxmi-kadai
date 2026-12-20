import { Sparkles } from 'lucide-react';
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
        'Discover Timeless Indian Elegance',
        'New Collection Now Available',
        'Handpicked Styles for Every Occasion',
        'Explore the Art of Traditional Fashion',
      ];

  const items = [...messages, ...messages];

  return (
    <div className="relative z-50 overflow-hidden bg-[#3F1525] text-[#FAF8F3] py-2 border-b border-[#C5A46D]/25">
      <div className="animate-marquee flex items-center gap-10 whitespace-nowrap text-[11px] uppercase tracking-[0.22em]">
        {items.map((msg, idx) => (
          <span key={idx} className="inline-flex items-center gap-4">
            <Sparkles className="h-3 w-3 text-[#C5A46D] shrink-0" />
            <span>{msg}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
