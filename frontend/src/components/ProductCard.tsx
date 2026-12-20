import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, Eye, ShoppingBag, Star } from 'lucide-react';
import type { Product } from '../types';
import { formatINR } from '../lib/format';
import { useStore } from '../store/useStore';

interface ProductCardProps {
  product: Product;
  index?: number;
  isBestSeller?: boolean;
}

export function ProductCard({ product, index = 0, isBestSeller = false }: ProductCardProps) {
  const [hovered, setHovered] = useState(false);
  const { wishlistIds, toggleWishlist, addToCart, setQuickViewProduct } = useStore();
  const inWishlist = wishlistIds.includes(product._id);

  const primaryImg = product.images[0]?.url || '/images/cat-silk-sarees.jpg';
  const secondaryImg = product.images[1]?.url || primaryImg;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const defaultColor = product.colors?.[0]?.name || '';
    const availableSize =
      product.sizes?.find((s) => s.stock > 0)?.size || product.sizes?.[0]?.size || '';

    addToCart({
      productId: product._id,
      product: {
        _id: product._id,
        name: product.name,
        slug: product.slug,
        price: product.price,
        originalPrice: product.originalPrice,
        discountPercent: product.discountPercent,
        image: primaryImg,
        stock: product.stock,
        category: product.category,
      },
      quantity: 1,
      selectedColor: defaultColor,
      selectedSize: availableSize,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.6, delay: Math.min(index * 0.06, 0.3), ease: [0.22, 1, 0.36, 1] }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group relative flex flex-col"
    >
      <Link
        to={`/product/${product.slug}`}
        className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-[#F1ECE3]"
      >
        {/* Primary image */}
        <img
          src={primaryImg}
          alt={product.name}
          loading="lazy"
          className={`h-full w-full object-cover transition-all duration-700 ease-out ${
            hovered ? 'scale-105' : 'scale-100'
          }`}
        />

        {/* Secondary crossfade image on hover */}
        {secondaryImg !== primaryImg && (
          <img
            src={secondaryImg}
            alt={`${product.name} alternate view`}
            loading="lazy"
            className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-out ${
              hovered ? 'opacity-100 scale-105' : 'opacity-0 scale-100'
            }`}
          />
        )}

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
          {isBestSeller && (
            <span className="rounded-full bg-[#3F1525] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[#C5A46D]">
              Best Seller
            </span>
          )}
          {product.isNewArrival && !isBestSeller && (
            <span className="rounded-full bg-[#FAF8F3]/95 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[#671F32] backdrop-blur-xs">
              New Arrival
            </span>
          )}
          {product.discountPercent > 0 && (
            <span className="rounded-full bg-[#671F32] px-2.5 py-0.5 text-[10px] font-medium text-white w-fit">
              {product.discountPercent}% OFF
            </span>
          )}
        </div>

        {/* Wishlist Heart */}
        <motion.button
          whileTap={{ scale: 0.78 }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product._id);
          }}
          aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF8F3]/90 text-[#24201E] backdrop-blur-xs transition-colors hover:bg-white shadow-sm"
        >
          <Heart
            className={`h-4 w-4 transition-colors ${
              inWishlist ? 'fill-[#671F32] text-[#671F32]' : 'text-[#24201E]'
            }`}
          />
        </motion.button>

        {/* Out of stock overlay */}
        {product.stock <= 0 && (
          <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
            <span className="rounded-full bg-white/95 px-4 py-1.5 text-xs uppercase tracking-[0.2em] text-[#24201E] font-medium">
              Sold Out
            </span>
          </div>
        )}

        {/* Hover Actions */}
        {product.stock > 0 && (
          <div
            className={`absolute inset-x-3 bottom-3 z-10 flex items-center gap-2 transition-all duration-300 ${
              hovered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3 pointer-events-none lg:pointer-events-none'
            }`}
          >
            <button
              onClick={handleQuickAdd}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-full bg-[#671F32] py-2.5 px-3 text-[11px] font-medium uppercase tracking-[0.14em] text-white shadow-lg transition-colors hover:bg-[#3F1525]"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Add to Bag</span>
            </button>
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setQuickViewProduct(product);
              }}
              aria-label="Quick view"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF8F3]/95 text-[#24201E] shadow-lg transition-colors hover:bg-white"
            >
              <Eye className="h-4 w-4" />
            </button>
          </div>
        )}
      </Link>

      {/* Product Info */}
      <div className="mt-3.5 space-y-1.5 px-0.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] uppercase tracking-[0.18em] text-[#671F32]/80 font-medium">
            {product.category?.name}
          </span>
          {product.reviewCount > 0 && (
            <span className="inline-flex items-center gap-1 text-xs text-[#24201E]/75">
              <Star className="h-3 w-3 fill-[#C5A46D] text-[#C5A46D]" />
              {product.averageRating.toFixed(1)}
            </span>
          )}
        </div>

        <Link to={`/product/${product.slug}`} className="block">
          <h3 className="font-serif-editorial text-lg leading-snug text-[#24201E] group-hover:text-[#671F32] transition-colors line-clamp-1">
            {product.name}
          </h3>
        </Link>

        <div className="flex items-center justify-between pt-0.5">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-semibold text-[#24201E]">{formatINR(product.price)}</span>
            {product.originalPrice > product.price && (
              <span className="text-xs text-[#24201E]/45 line-through">
                {formatINR(product.originalPrice)}
              </span>
            )}
          </div>

          {product.colors && product.colors.length > 0 && (
            <div className="flex items-center gap-1.5">
              {product.colors.slice(0, 3).map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  style={{ backgroundColor: c.hex }}
                  className="h-3 w-3 rounded-full border border-[#24201E]/20"
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
