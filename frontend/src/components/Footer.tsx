import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Instagram, Facebook, Youtube, MapPin, Phone, Mail, MessageCircle } from 'lucide-react';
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
    s?.whatsappNumber || '919150312075',
    'Namaste LAXMI Silks & Readymades! I have a question.'
  );

  return (
    <footer className="bg-[#111111] text-white border-t border-[#222222]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <div>
              <div className="text-2xl tracking-[0.22em] text-white font-semibold">LAXMI</div>
              <div className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D] mt-0.5">
                Silks &amp; Readymades
              </div>
            </div>
            <p className="text-sm text-white/70 leading-relaxed">
              Curated pure silk sarees, handloom weaves, kurtis, and bridal ensembles crafted for
              every celebration.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href={
                  s?.instagramUrl && !/laxmisilks/i.test(s.instagramUrl)
                    ? s.instagramUrl
                    : 'https://www.instagram.com/laxmi_silks_tirupur_?avpt=eDFnaXFvY24zeTlj'
                }
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/80 hover:border-[#C5A46D] hover:text-[#C5A46D] transition-colors"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href={
                  s?.facebookUrl && !/laxmisilks|facebook\.com\/laxmisilk$/i.test(s.facebookUrl)
                    ? s.facebookUrl
                    : 'https://www.facebook.com/share/1DJoLJWMeQ/?mibextid=wwXIfr'
                }
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/80 hover:border-[#C5A46D] hover:text-[#C5A46D] transition-colors"
              >
                <Facebook className="h-4 w-4" />
              </a>
              <a
                href={s?.youtubeUrl || 'https://youtube.com/@laxmisilk?si=09_5YxdJa17bEY3C'}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/80 hover:border-[#C5A46D] hover:text-[#C5A46D] transition-colors"
              >
                <Youtube className="h-4 w-4" />
              </a>
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/80 hover:border-[#C5A46D] hover:text-[#C5A46D] transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-xs uppercase tracking-[0.18em] text-[#C5A46D] font-semibold mb-4">
              Collections
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>
                <Link to="/shop?category=silk-sarees" className="hover:text-white transition-colors">
                  Silk Sarees
                </Link>
              </li>
              <li>
                <Link to="/shop?category=designer-sarees" className="hover:text-white transition-colors">
                  Designer Sarees
                </Link>
              </li>
              <li>
                <Link to="/shop?category=kurtis" className="hover:text-white transition-colors">
                  Kurtis
                </Link>
              </li>
              <li>
                <Link to="/shop?category=wedding-collection" className="hover:text-white transition-colors">
                  Wedding Collection
                </Link>
              </li>
              <li>
                <Link to="/shop?isNewArrival=true" className="hover:text-white transition-colors">
                  New Arrivals
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs uppercase tracking-[0.18em] text-[#C5A46D] font-semibold mb-4">
              Customer Care
            </h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              <li>
                <Link to="/wishlist" className="hover:text-white transition-colors">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/track-order" className="hover:text-white transition-colors">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link to="/policies/shipping" className="hover:text-white transition-colors">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link to="/policies/returns" className="hover:text-white transition-colors">
                  Return &amp; Refund Policy
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs uppercase tracking-[0.18em] text-[#C5A46D] font-semibold mb-4">
              Boutique
            </h3>
            <ul className="space-y-3 text-sm text-white/75">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#C5A46D] shrink-0 mt-1" />
                <span>
                  {s?.storeAddress ||
                    '18E Ramana Complex, Sirupooluvapatti Pirivu, 15 - Velampalayam, Tirupur - 641652'}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[#C5A46D] shrink-0" />
                <span>{s?.supportPhone || '+91 91503 12075'}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-[#C5A46D] shrink-0" />
                <span>{s?.supportEmail || 'onlykumeshkumar@gmail.com'}</span>
              </li>
              <li>
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs text-[#C5A46D] hover:underline"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  <span>WhatsApp: +{s?.whatsappNumber || '919150312075'}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/55">
          <p>&copy; {new Date().getFullYear()} LAXMI Silks &amp; Readymades. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/policies/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link to="/policies/terms" className="hover:text-white transition-colors">
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
