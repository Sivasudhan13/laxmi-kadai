import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Phone, Mail, MessageCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { buildWhatsAppLink } from '../lib/format';
import type { StoreSettings } from '../types';
import { SEO } from '../components/SEO';

export function StoryPage() {
  return (
    <div className="bg-[#FAF8F3] py-16 sm:py-24">
      <SEO
        title="Our Heritage Story"
        description="Discover the craft, looms, and philosophy behind LAXMI Silks & Readymades."
      />
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
            Our Heritage
          </span>
          <h1 className="font-serif-editorial text-4xl sm:text-6xl text-[#24201E]">
            More Than Fashion. A Celebration of Tradition.
          </h1>
          <p className="text-base text-[#24201E]/75 leading-relaxed">
            Founded with a deep reverence for Indian handloom artistry, LAXMI Silks &amp;
            Readymades brings together master weavers from Kanchipuram, Varanasi, and Chanderi with
            contemporary tailoring for the modern wardrobe.
          </p>
        </div>

        <div className="overflow-hidden rounded-[2rem] shadow-xl">
          <img
            src="/images/signature-campaign.jpg"
            alt="LAXMI Heritage Atelier"
            className="aspect-[16/9] w-full object-cover"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 text-sm sm:text-base text-[#24201E]/80 leading-relaxed">
          <p>
            Each Kanjeevaram and Banarasi saree in our boutique is selected for its weave density,
            pure mulberry silk lustre, and authentic zari craftsmanship. We believe luxury is
            quiet, tactile, and enduring—meant to accompany you through weddings, festivals, and
            cherished family milestones.
          </p>
          <p>
            Alongside our heirloom sarees, our readymade anarkalis, Chanderi kurtis, and unstitched
            salwar sets offer effortless grace for every day, backed by personalized styling
            assistance both in-store and online.
          </p>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { data } = useQuery({
    queryKey: ['store-settings'],
    queryFn: () => apiFetch<{ settings: StoreSettings }>('/api/settings'),
  });
  const s = data?.settings;
  const whatsappLink = buildWhatsAppLink(
    s?.whatsappNumber || '919150312075',
    'Namaste LAXMI Concierge! I would like assistance.'
  );

  return (
    <div className="bg-[#FAF8F3] py-16 sm:py-24">
      <SEO title="Contact & Flagship Boutique" />
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
            Personal Concierge
          </span>
          <h1 className="mt-2 font-serif-editorial text-4xl sm:text-5xl text-[#24201E]">
            Visit or Connect With Us
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-3xl border border-[#E8E4DE] bg-white p-7 space-y-3">
            <MapPin className="h-6 w-6 text-[#671F32]" />
            <h2 className="font-serif-editorial text-2xl">Flagship Boutique</h2>
            <p className="text-sm text-[#24201E]/75">
              {s?.storeAddress ||
                '18E Ramana Complex, Sirupooluvapatti Pirivu, 15 - Velampalayam, Tirupur - 641652'}
            </p>
          </div>
          <div className="rounded-3xl border border-[#E8E4DE] bg-white p-7 space-y-3">
            <Phone className="h-6 w-6 text-[#671F32]" />
            <h2 className="font-serif-editorial text-2xl">Call or Email</h2>
            <p className="text-sm text-[#24201E]/75">{s?.supportPhone || '+91 91503 12075'}</p>
            <p className="text-sm text-[#24201E]/75 flex items-center gap-1.5">
              <Mail className="h-4 w-4 text-[#C5A46D]" />
              {s?.supportEmail || 'onlykumeshkumar@gmail.com'}
            </p>
          </div>
          <div className="rounded-3xl border border-[#E8E4DE] bg-[#3F1525] text-white p-7 space-y-4">
            <MessageCircle className="h-6 w-6 text-[#C5A46D]" />
            <h2 className="font-serif-editorial text-2xl">WhatsApp Styling</h2>
            <p className="text-sm text-[#FAF8F3]/80">
              Speak directly with our boutique stylists for drape videos, sizing, and bridal
              appointments.
            </p>
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block rounded-full bg-[#C5A46D] px-6 py-2.5 text-xs uppercase tracking-[0.18em] font-semibold text-[#24201E]"
            >
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

const POLICIES: Record<string, { title: string; body: string[] }> = {
  privacy: {
    title: 'Privacy Policy',
    body: [
      'LAXMI Silks & Readymades respects your privacy and safeguards your personal information.',
      'We collect only the contact, delivery, and order information needed to fulfill your purchases and enhance your boutique experience. Payment transactions are processed securely through encrypted gateways.',
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    body: [
      'By accessing and placing an order with LAXMI Silks & Readymades, you agree to our terms of service.',
      'All handloom weaves may exhibit subtle artisanal variations that attest to their authentic handcrafted origin. Prices are listed in INR inclusive of applicable taxes.',
    ],
  },
  shipping: {
    title: 'Shipping Policy',
    body: [
      'Orders are carefully steamed, folded in protective muslin/butter-paper packaging, and dispatched within 24–48 business hours.',
      'Complimentary insured shipping is provided on orders above ₹2,999 across India. Standard delivery takes 3–7 business days depending on destination.',
    ],
  },
  returns: {
    title: 'Return & Refund Policy',
    body: [
      'We offer a 7-day return or exchange window from the date of delivery for unused, unwashed garments with original tags and Silk Mark seals intact.',
      'Refunds for verified online payments are processed back to the original payment method within 5–7 business days after quality inspection.',
    ],
  },
};

export function PolicyPage() {
  const { type } = useParams<{ type: string }>();
  const policy = POLICIES[type || 'privacy'] || POLICIES.privacy;

  return (
    <div className="bg-[#FAF8F3] py-16 sm:py-24">
      <SEO title={policy.title} />
      <div className="mx-auto max-w-3xl px-4 sm:px-6 space-y-6">
        <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
          Boutique Policies
        </span>
        <h1 className="font-serif-editorial text-4xl sm:text-5xl text-[#24201E]">{policy.title}</h1>
        <div className="space-y-4 text-sm sm:text-base text-[#24201E]/80 leading-relaxed">
          {policy.body.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </div>
    </div>
  );
}
