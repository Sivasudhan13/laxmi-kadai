import { MessageCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { buildWhatsAppLink } from '../lib/format';
import type { StoreSettings } from '../types';

export function WhatsAppButton() {
  const { data } = useQuery({
    queryKey: ['store-settings'],
    queryFn: () => apiFetch<{ settings: StoreSettings }>('/api/settings'),
    staleTime: 1000 * 60 * 5,
  });

  const phone = data?.settings?.whatsappNumber || '919876543210';
  const href = buildWhatsAppLink(
    phone,
    'Namaste LAXMI Concierge! I would like personal shopping assistance regarding your collections.'
  );

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-6 right-5 z-40 group flex items-center gap-2.5 rounded-full bg-[#3F1525] px-4 py-3 text-white shadow-xl border border-[#C5A46D]/50 transition-all hover:bg-[#671F32] hover:scale-105"
    >
      <MessageCircle className="h-5 w-5 text-[#C5A46D]" />
      <span className="hidden sm:inline text-xs uppercase tracking-[0.16em] font-medium">
        Concierge
      </span>
    </a>
  );
}
