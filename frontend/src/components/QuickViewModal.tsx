import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { X, ShoppingBag, Heart, ArrowRight } from 'lucide-react';
import { useStore } from '../store/useStore';
import { apiFetch } from '../lib/api';
import { formatINR } from '../lib/format';
import type { StoreSettings } from '../types';

export function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addToCart, wishlistIds, toggleWishlist } =
    useStore();
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');

  const { data: settingsData } = useQuery({
    queryKey: ['store-settings'],
    queryFn: () => apiFetch<{ settings: StoreSettings }>('/api/settings'),
    staleTime: 1000 * 60 * 2,
  });
  const enableSizeS = Boolean(settingsData?.settings?.enableSizeS);
  const visibleSizes = (quickViewProduct?.sizes || []).filter(
    (s) => enableSizeS || s.size.toUpperCase() !== 'S'
  );

  useEffect(() => {
    if (quickViewProduct) {
      setSelectedColor(quickViewProduct.colors?.[0]?.name || '');
      const allowed = (quickViewProduct.sizes || []).filter(
        (s) => enableSizeS || s.size.toUpperCase() !== 'S'
      );
      const firstAvail = allowed.find((s) => s.stock > 0)?.size || allowed[0]?.size || '';
      setSelectedSize(firstAvail);
    }
  }, [quickViewProduct, enableSizeS]);

  const inWishlist = quickViewProduct ? wishlistIds.includes(quickViewProduct._id) : false;

  const handleAdd = () => {
    if (!quickViewProduct) return;
    addToCart({
      productId: quickViewProduct._id,
      product: {
        _id: quickViewProduct._id,
        name: quickViewProduct.name,
        slug: quickViewProduct.slug,
        price: quickViewProduct.price,
        originalPrice: quickViewProduct.originalPrice,
        discountPercent: quickViewProduct.discountPercent,
        image: quickViewProduct.images[0]?.url || '',
        stock: quickViewProduct.stock,
        category: quickViewProduct.category,
      },
      quantity: 1,
      selectedColor,
      selectedSize,
    });
    setQuickViewProduct(null);
  };

  return (
    <AnimatePresence>
      {quickViewProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setQuickViewProduct(null)}
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 18 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 grid w-full max-w-3xl grid-cols-1 md:grid-cols-2 overflow-hidden rounded-3xl bg-[#FAF8F3] shadow-2xl"
          >
            <button
              onClick={() => setQuickViewProduct(null)}
              aria-label="Close quick view"
              className="absolute top-4 right-4 z-20 rounded-full bg-white/90 p-2 text-[#24201E] hover:bg-white shadow-sm"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="aspect-[3/4] bg-[#F1ECE3]">
              <img
                src={quickViewProduct.images[0]?.url}
                alt={quickViewProduct.name}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8">
              <div className="space-y-4">
                <span className="text-[11px] uppercase tracking-[0.22em] text-[#671F32] font-medium">
                  {quickViewProduct.category?.name}
                </span>
                <h3 className="font-serif-editorial text-2xl sm:text-3xl text-[#24201E]">
                  {quickViewProduct.name}
                </h3>

                <div className="flex items-baseline gap-3">
                  <span className="text-xl font-semibold text-[#24201E]">
                    {formatINR(quickViewProduct.price)}
                  </span>
                  {quickViewProduct.originalPrice > quickViewProduct.price && (
                    <span className="text-sm text-[#24201E]/45 line-through">
                      {formatINR(quickViewProduct.originalPrice)}
                    </span>
                  )}
                </div>

                <p className="text-sm text-[#24201E]/75 leading-relaxed line-clamp-3">
                  {quickViewProduct.description}
                </p>

                {quickViewProduct.colors?.length > 0 && (
                  <div>
                    <div className="text-xs uppercase tracking-[0.16em] text-[#24201E]/60 mb-2">
                      Colour: <span className="text-[#24201E] font-medium">{selectedColor}</span>
                    </div>
                    <div className="flex gap-2">
                      {quickViewProduct.colors.map((c) => (
                        <button
                          key={c.name}
                          onClick={() => setSelectedColor(c.name)}
                          style={{ backgroundColor: c.hex }}
                          title={c.name}
                          className={`h-7 w-7 rounded-full border-2 transition-transform ${
                            selectedColor === c.name
                              ? 'border-[#671F32] scale-110'
                              : 'border-white shadow-xs'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {visibleSizes.length > 0 && (
                  <div>
                    <div className="text-xs uppercase tracking-[0.16em] text-[#24201E]/60 mb-2">
                      Size
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {visibleSizes.map((s) => (
                        <button
                          key={s.size}
                          disabled={s.stock <= 0}
                          onClick={() => setSelectedSize(s.size)}
                          className={`rounded-full px-3.5 py-1.5 text-xs border transition-colors ${
                            selectedSize === s.size
                              ? 'border-[#671F32] bg-[#671F32] text-white'
                              : s.stock <= 0
                              ? 'border-[#E8E4DE] text-[#24201E]/30 line-through cursor-not-allowed'
                              : 'border-[#E8E4DE] bg-white text-[#24201E] hover:border-[#671F32]'
                          }`}
                        >
                          {s.size}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 space-y-3 pt-4 border-t border-[#E8E4DE]">
                <div className="flex gap-2.5">
                  <button
                    onClick={handleAdd}
                    disabled={quickViewProduct.stock <= 0}
                    className="flex-1 flex items-center justify-center gap-2 rounded-full bg-[#671F32] py-3.5 text-xs uppercase tracking-[0.18em] font-medium text-white hover:bg-[#3F1525] disabled:opacity-50 transition-colors"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>{quickViewProduct.stock > 0 ? 'Add to Bag' : 'Sold Out'}</span>
                  </button>
                  <button
                    onClick={() => toggleWishlist(quickViewProduct._id)}
                    aria-label="Wishlist"
                    className="flex h-12 w-12 items-center justify-center rounded-full border border-[#E8E4DE] bg-white hover:border-[#671F32]"
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        inWishlist ? 'fill-[#671F32] text-[#671F32]' : 'text-[#24201E]'
                      }`}
                    />
                  </button>
                </div>

                <Link
                  to={`/product/${quickViewProduct.slug}`}
                  onClick={() => setQuickViewProduct(null)}
                  className="flex items-center justify-center gap-1.5 text-xs uppercase tracking-[0.18em] text-[#671F32] font-medium py-1"
                >
                  <span>View Full Product Details</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
