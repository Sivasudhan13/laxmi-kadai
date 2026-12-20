import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, ArrowRight } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useStore } from '../store/useStore';
import { apiFetch } from '../lib/api';
import { formatINR } from '../lib/format';
import type { Product } from '../types';

export function SearchOverlay() {
  const { isSearchOpen, setSearchOpen } = useStore();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(t);
  }, [query]);

  const { data, isFetching } = useQuery({
    queryKey: ['search-products', debounced],
    queryFn: () =>
      apiFetch<{ products: Product[] }>(
        `/api/products?search=${encodeURIComponent(debounced)}&limit=6`
      ),
    enabled: isSearchOpen && debounced.length >= 2,
  });

  const results = data?.products || [];

  return (
    <AnimatePresence>
      {isSearchOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex flex-col bg-[#FAF8F3]/98 backdrop-blur-lg"
        >
          <div className="mx-auto w-full max-w-4xl px-6 pt-8 pb-4">
            <div className="flex items-center justify-between border-b border-[#C5A46D]/60 pb-4">
              <div className="flex flex-1 items-center gap-3">
                <Search className="h-5 w-5 text-[#671F32]" />
                <input
                  autoFocus
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search silk sarees, Kanjeevaram, organza, kurtis..."
                  className="w-full bg-transparent font-serif-editorial text-2xl sm:text-3xl text-[#24201E] placeholder:text-[#24201E]/35 focus:outline-none"
                />
              </div>
              <button
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="rounded-full p-2 text-[#24201E]/70 hover:bg-[#F1ECE3]"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
          </div>

          <div className="mx-auto w-full max-w-4xl flex-1 overflow-y-auto px-6 py-6">
            {debounced.length < 2 ? (
              <div className="space-y-4">
                <p className="text-xs uppercase tracking-[0.22em] text-[#24201E]/55">
                  Popular Searches
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {['Kanjeevaram', 'Banarasi', 'Organza', 'Bridal', 'Cotton Saree', 'Anarkali'].map(
                    (term) => (
                      <button
                        key={term}
                        onClick={() => setQuery(term)}
                        className="rounded-full border border-[#E8E4DE] bg-white px-4 py-2 text-xs text-[#24201E] hover:border-[#671F32] hover:text-[#671F32] transition-colors"
                      >
                        {term}
                      </button>
                    )
                  )}
                </div>
              </div>
            ) : isFetching ? (
              <p className="text-sm text-[#24201E]/60">Searching the atelier...</p>
            ) : results.length === 0 ? (
              <p className="text-sm text-[#24201E]/65">
                No creations found matching &ldquo;{debounced}&rdquo;.
              </p>
            ) : (
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-xs uppercase tracking-[0.2em] text-[#24201E]/60">
                    Results
                  </span>
                  <Link
                    to={`/shop?search=${encodeURIComponent(debounced)}`}
                    onClick={() => setSearchOpen(false)}
                    className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-[#671F32] font-medium"
                  >
                    <span>View All</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                  {results.map((product) => (
                    <Link
                      key={product._id}
                      to={`/product/${product.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="group flex gap-3.5 rounded-2xl bg-white p-3 border border-[#E8E4DE] hover:border-[#C5A46D] transition-colors"
                    >
                      <img
                        src={product.images[0]?.url}
                        alt={product.name}
                        className="h-20 w-16 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex flex-col justify-center">
                        <span className="text-[10px] uppercase tracking-[0.18em] text-[#671F32]">
                          {product.category?.name}
                        </span>
                        <h4 className="font-serif-editorial text-base text-[#24201E] group-hover:text-[#671F32] line-clamp-1">
                          {product.name}
                        </h4>
                        <span className="mt-1 text-xs font-semibold text-[#24201E]">
                          {formatINR(product.price)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
