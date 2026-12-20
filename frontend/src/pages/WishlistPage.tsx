import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Heart, ArrowRight } from 'lucide-react';
import { useStore } from '../store/useStore';
import { apiFetch } from '../lib/api';
import type { Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { SEO } from '../components/SEO';

export function WishlistPage() {
  const { wishlistIds } = useStore();

  const { data, isLoading } = useQuery({
    queryKey: ['all-products-for-wishlist'],
    queryFn: () => apiFetch<{ products: Product[] }>('/api/products?limit=48'),
    enabled: wishlistIds.length > 0,
  });

  const savedProducts = (data?.products || []).filter((p) => wishlistIds.includes(p._id));

  return (
    <div className="min-h-[80vh] bg-[#FAF8F3] py-14 sm:py-20">
      <SEO title="Saved Wishlist" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="border-b border-[#E8E4DE] pb-6 mb-10">
          <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
            Curated by You
          </span>
          <h1 className="mt-2 font-serif-editorial text-4xl sm:text-5xl text-[#24201E]">
            Your Saved Wishlist
          </h1>
        </div>

        {wishlistIds.length === 0 ? (
          <div className="rounded-3xl border border-[#E8E4DE] bg-white p-12 text-center max-w-xl mx-auto">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F1ECE3] text-[#671F32]">
              <Heart className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-serif-editorial text-3xl text-[#24201E]">
              Your Wishlist is Empty
            </h2>
            <p className="mt-2 text-sm text-[#24201E]/70">
              Tap the heart icon on any saree or ensemble to save it here for later.
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#671F32] px-7 py-3 text-xs uppercase tracking-[0.18em] text-white"
            >
              <span>Explore Boutique</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : isLoading ? (
          <p className="text-sm text-[#24201E]/60">Loading your saved pieces...</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 sm:gap-7">
            {savedProducts.map((p, idx) => (
              <ProductCard key={p._id} product={p} index={idx} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
