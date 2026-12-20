import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Instagram, Facebook, MapPin, Phone, Mail, MessageCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { buildWhatsAppLink } from '../lib/format';
import type { StoreSettings } from '../types';

export function Footer() {
  const { data } = useQuery({
    queryKey: ['store-settings'],
    queryFn: () => apiFetch<{ settings: StoreSettings }>('/api/settings'),
    staleTime: 1000 * 60 * 5,
  });

  const s = data?.settings;
  const whatsappLink = buildWhatsAppLink(
    s?.whatsappNumber || '919876543210',
    'Namaste LAXMI Silks & Readymades! I have a question.'
  );

  return (
    <footer className="bg-[#3F1525] text-[#FAF8F3] border-t border-[#C5A46D]/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
          {/* Brand Column */}
          <div className="space-y-4">
            <div>
              <div className="font-serif-editorial text-3xl tracking-[0.24em] text-[#C5A46D] font-semibold">
                LAXMI
              </div>
              <div className="text-[10px] uppercase tracking-[0.3em] text-[#FAF8F3]/70 mt-1">
                Silks & Readymades
              </div>
            </div>
            <p className="text-sm text-[#FAF8F3]/75 leading-relaxed">
              Celebrating the timeless artistry of Indian handloom silks, heirloom Kanjeevarams,
              and contemporary ethnic couture crafted for life&rsquo;s most cherished moments.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <a
                href={s?.instagramUrl || 'https://instagram.com'}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#C5A46D]/40 text-[#C5A46D] hover:bg-[#C5A46D] hover:text-[#3F1525] transition-colors"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href={s?.facebookUrl || 'https://facebook.com'}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#C5A46D]/40 text-[#C5A46D] hover:bg-[#C5A46D] hover:text-[#3F1525] transition-colors"
              >
                <Facebook className="h-4 w-4" />
              </a>
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#C5A46D]/40 text-[#C5A46D] hover:bg-[#C5A46D] hover:text-[#3F1525] transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Shop Links */}
          <div>
            <h3 className="text-xs uppercase tracking-[0.22em] text-[#C5A46D] font-semibold mb-5">
              Shop
            </h3>
            <ul className="space-y-3 text-sm text-[#FAF8F3]/80">
              <li>
                <Link to="/shop?category=silk-sarees" className="hover:text-[#C5A46D] transition-colors">
                  Silk Sarees
                </Link>
              </li>
              <li>
                <Link to="/shop?category=designer-sarees" className="hover:text-[#C5A46D] transition-colors">
                  Designer Sarees
                </Link>
              </li>
              <li>
                <Link to="/shop?category=wedding-collection" className="hover:text-[#C5A46D] transition-colors">
                  Wedding Collection
                </Link>
              </li>
              <li>
                <Link to="/shop?category=readymade-collections" className="hover:text-[#C5A46D] transition-colors">
                  Readymade Ensembles
                </Link>
              </li>
              <li>
                <Link to="/shop?isNewArrival=true" className="hover:text-[#C5A46D] transition-colors">
                  New Arrivals
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <h3 className="text-xs uppercase tracking-[0.22em] text-[#C5A46D] font-semibold mb-5">
              Customer Care
            </h3>
            <ul className="space-y-3 text-sm text-[#FAF8F3]/80">
              <li>
                <Link to="/wishlist" className="hover:text-[#C5A46D] transition-colors">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/track-order" className="hover:text-[#C5A46D] transition-colors">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link to="/policies/shipping" className="hover:text-[#C5A46D] transition-colors">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link to="/policies/returns" className="hover:text-[#C5A46D] transition-colors">
                  Return & Refund Policy
                </Link>
              </li>
              <li>
                <Link to="/story" className="hover:text-[#C5A46D] transition-colors">
                  Our Heritage Story
                </Link>
              </li>
            </ul>
          </div>

          {/* Boutique & Contact */}
          <div>
            <h3 className="text-xs uppercase tracking-[0.22em] text-[#C5A46D] font-semibold mb-5">
              Flagship Boutique
            </h3>
            <ul className="space-y-3.5 text-sm text-[#FAF8F3]/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#C5A46D] shrink-0 mt-1" />
                <span>
                  {s?.storeAddress ||
                    '42 Heritage Silk Arcade, Jayanagar 4th Block, Bengaluru, Karnataka 560011'}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[#C5A46D] shrink-0" />
                <span>{s?.supportPhone || '+91 98765 43210'}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-[#C5A46D] shrink-0" />
                <span>{s?.supportEmail || 'concierge@laxmisilks.com'}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-14 pt-8 border-t border-[#C5A46D]/20 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FAF8F3]/60">
          <p>&copy; {new Date().getFullYear()} LAXMI Silks &amp; Readymades. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/policies/privacy" className="hover:text-[#C5A46D] transition-colors">
              Privacy Policy
            </Link>
            <Link to="/policies/terms" className="hover:text-[#C5A46D] transition-colors">
              Terms &amp; Conditions
            </Link>
            <Link to="/policies/shipping" className="hover:text-[#C5A46D] transition-colors">
              Shipping Policy
            </Link>
            <Link to="/policies/returns" className="hover:text-[#C5A46D] transition-colors">
              Return &amp; Refund Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
