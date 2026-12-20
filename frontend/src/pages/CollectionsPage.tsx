import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { Collection } from '../types';
import { RevealOnScroll } from '../components/animations/MotionPrimitives';
import { SEO } from '../components/SEO';

export function CollectionsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['collections'],
    queryFn: () => apiFetch<{ collections: Collection[] }>('/api/collections'),
  });

  const collections = data?.collections || [];

  return (
    <div className="min-h-screen bg-[#FAF8F3] py-14 sm:py-20">
      <SEO
        title="Signature Collections"
        description="Explore curated silk and ethnic fashion collections at LAXMI Silks & Readymades."
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-14">
          <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
            Editorial Capsules
          </span>
          <h1 className="mt-2 font-serif-editorial text-4xl sm:text-6xl text-[#24201E]">
            Signature Collections
          </h1>
          <p className="mt-4 text-base text-[#24201E]/75">
            Each LAXMI capsule is thoughtfully woven around a story of regional heritage,
            artisanal zari, and timeless celebration.
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-8">
            {[1, 2].map((i) => (
              <div key={i} className="h-96 rounded-3xl bg-[#E8E4DE] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-16">
            {collections.map((col, idx) => (
              <RevealOnScroll
                key={col._id}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-[2rem] bg-white p-6 sm:p-10 border border-[#E8E4DE] shadow-xs"
              >
                <div
                  className={`lg:col-span-7 overflow-hidden rounded-2xl ${
                    idx % 2 === 1 ? 'lg:order-2' : ''
                  }`}
                >
                  <img
                    src={col.heroImage}
                    alt={col.name}
                    className="aspect-[16/10] w-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                </div>
                <div className={`lg:col-span-5 space-y-4 ${idx % 2 === 1 ? 'lg:order-1' : ''}`}>
                  <span className="text-xs uppercase tracking-[0.24em] text-[#C5A46D] font-semibold">
                    {col.subtitle}
                  </span>
                  <h2 className="font-serif-editorial text-3xl sm:text-4xl text-[#24201E]">
                    {col.name}
                  </h2>
                  <p className="text-sm sm:text-base text-[#24201E]/75 leading-relaxed">
                    {col.description}
                  </p>
                  <Link
                    to={`/shop?collection=${col.slug}`}
                    className="inline-flex items-center gap-2 rounded-full bg-[#671F32] px-7 py-3 text-xs uppercase tracking-[0.18em] text-white hover:bg-[#3F1525] transition-colors"
                  >
                    <span>Explore {col.name}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </RevealOnScroll>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
