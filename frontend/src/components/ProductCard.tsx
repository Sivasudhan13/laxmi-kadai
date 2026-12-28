import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Heart, Eye, ShoppingBag, Star } from 'lucide-react';
import type { CardShape, Product, StoreSettings } from '../types';
import { apiFetch } from '../lib/api';
import { formatINR } from '../lib/format';
import { useStore } from '../store/useStore';

const CARD_SHAPE_CLASSES: Record<CardShape, string> = {
  rounded: 'rounded-lg',
  sharp: 'rounded-none',
  soft: 'rounded-2xl',
  arch: 'rounded-t-[40px] rounded-b-lg',
  pill: 'rounded-[28px]',
};

interface ProductCardProps {
  product: Product;
  index?: number;
  isBestSeller?: boolean;
}

export function ProductCard({ product, isBestSeller = false }: ProductCardProps) {
  const [hovered, setHovered] = useState(false);
  const { wishlistIds, toggleWishlist, addToCart, setQuickViewProduct } = useStore();
  const inWishlist = wishlistIds.includes(product._id);

  const { data: settingsData } = useQuery({
    queryKey: ['store-settings'],
    queryFn: () => apiFetch<{ settings: StoreSettings }>('/api/settings'),
    staleTime: 1000 * 60 * 2,
  });
  const enableSizeS = Boolean(settingsData?.settings?.enableSizeS);
  const shapeClass =
    CARD_SHAPE_CLASSES[settingsData?.settings?.productCardShape || 'rounded'] || 'rounded-lg';

  const primaryImg = product.images[0]?.url || '/images/cat-silk-sarees.jpg';
  const secondaryImg = product.images[1]?.url || primaryImg;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const defaultColor = product.colors?.[0]?.name || '';
    const allowedSizes = (product.sizes || []).filter(
      (s) => enableSizeS || s.size.toUpperCase() !== 'S'
    );
    const availableSize =
      allowedSizes.find((s) => s.stock > 0)?.size || allowedSizes[0]?.size || '';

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
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group relative flex flex-col"
    >
      <Link
        to={`/product/${product.slug}`}
        className={`relative aspect-[4/5] w-full overflow-hidden ${shapeClass} bg-[#F6F6F6] border border-[#EAEAEA]`}
      >
        <img
          src={primaryImg}
          alt={product.name}
          loading="lazy"
          className={`h-full w-full object-cover object-top transition-transform duration-500 ease-out ${
            hovered ? 'scale-105' : 'scale-100'
          }`}
        />

        {secondaryImg !== primaryImg && (
          <img
            src={secondaryImg}
            alt={`${product.name} alternate view`}
            loading="lazy"
            className={`absolute inset-0 h-full w-full object-cover object-top transition-all duration-500 ease-out ${
              hovered ? 'opacity-100 scale-105' : 'opacity-0 scale-100'
            }`}
          />
        )}

        {/* Top Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1 z-10">
          {isBestSeller && (
            <span className="rounded bg-[#111111] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white">
              Best Seller
            </span>
          )}
          {product.isNewArrival && !isBestSeller && (
            <span className="rounded bg-white/95 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#111111] shadow-2xs">
              New
            </span>
          )}
          {product.discountPercent > 0 && (
            <span className="rounded bg-[#671F32] px-1.5 py-0.5 text-[9px] font-semibold text-white w-fit">
              -{product.discountPercent}%
            </span>
          )}
        </div>

        {/* Wishlist Heart */}
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product._id);
          }}
          aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute top-2 right-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#111111] shadow-xs transition-transform active:scale-90 hover:bg-white"
        >
          <Heart
            className={`h-3.5 w-3.5 ${
              inWishlist ? 'fill-[#671F32] text-[#671F32]' : 'text-[#111111]'
            }`}
          />
        </button>

        {product.stock <= 0 && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <span className="rounded bg-white px-2.5 py-0.5 text-[10px] uppercase tracking-wider text-[#111111] font-semibold">
              Sold Out
            </span>
          </div>
        )}

        {/* Compact Quick Add & Quick View */}
        {product.stock > 0 && (
          <div
            className={`absolute inset-x-1.5 bottom-1.5 z-10 flex items-center gap-1 transition-all duration-200 ${
              hovered ? 'opacity-100 translate-y-0' : 'lg:opacity-0 lg:translate-y-1.5'
            }`}
          >
            <button
              onClick={handleQuickAdd}
              className="flex-1 flex items-center justify-center gap-1 rounded-md bg-[#111111] py-1.5 px-2 text-[10px] font-medium uppercase tracking-wider text-white shadow hover:bg-[#671F32] transition-colors"
            >
              <ShoppingBag className="h-3 w-3" />
              <span>Add to Cart</span>
            </button>
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setQuickViewProduct(product);
              }}
              aria-label="Quick view"
              className="flex h-7 w-7 items-center justify-center rounded-md bg-white text-[#111111] shadow hover:bg-[#F6F6F6]"
            >
              <Eye className="h-3 w-3" />
            </button>
          </div>
        )}
      </Link>

      {/* Compact Product Info */}
      <div className="mt-2 space-y-0.5">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[9px] uppercase tracking-[0.12em] text-[#671F32] font-medium truncate">
            {product.category?.name}
          </span>
          {product.reviewCount > 0 && (
            <span className="inline-flex items-center gap-0.5 text-[10px] text-[#111111]/75 shrink-0">
              <Star className="h-2.5 w-2.5 fill-[#C5A46D] text-[#C5A46D]" />
              {product.averageRating.toFixed(1)}
            </span>
          )}
        </div>

        <Link to={`/product/${product.slug}`} className="block">
          <h3 className="text-xs sm:text-[13px] font-medium text-[#111111] group-hover:text-[#671F32] transition-colors line-clamp-1">
            {product.name}
          </h3>
        </Link>

        <div className="flex items-center justify-between">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xs sm:text-sm font-semibold text-[#111111]">
              {formatINR(product.price)}
            </span>
            {product.originalPrice > product.price && (
              <span className="text-[11px] text-[#111111]/45 line-through">
                {formatINR(product.originalPrice)}
              </span>
            )}
          </div>

          {product.colors && product.colors.length > 0 && (
            <div className="flex items-center gap-1" title={product.colors.map((c) => c.name).join(', ')}>
              {product.colors.slice(0, 4).map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  style={{ backgroundColor: c.hex }}
                  className="h-2.5 w-2.5 rounded-full border border-black/20"
                />
              ))}
              {product.colors.length > 4 && (
                <span className="text-[9px] text-[#111111]/60">+{product.colors.length - 4}</span>
              )}
            </div>
          )}
        </div>

        {product.sizes && product.sizes.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 pt-0.5">
            {product.sizes
              .filter((s) => s.stock > 0 && (enableSizeS || s.size.toUpperCase() !== 'S'))
              .slice(0, 6)
              .map((s) => (
                <span
                  key={s.size}
                  className="rounded border border-[#EAEAEA] bg-[#FAF8F3] px-1 py-0.2 text-[9px] text-[#111111]/70"
                >
                  {s.size.replace(' (6.2m)', '')}
                </span>
              ))}
            {product.sizes.filter((s) => s.stock > 0 && (enableSizeS || s.size.toUpperCase() !== 'S')).length > 6 && (
              <span className="text-[9px] text-[#111111]/55">
                +{product.sizes.filter((s) => s.stock > 0 && (enableSizeS || s.size.toUpperCase() !== 'S')).length - 6}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
