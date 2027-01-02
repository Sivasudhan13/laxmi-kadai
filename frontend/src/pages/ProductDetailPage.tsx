import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Heart,
  ShoppingBag,
  Minus,
  Plus,
  Maximize2,
  X,
  Star,
  CheckCircle2,
  MessageCircle,
  Truck,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { buildWhatsAppLink, formatINR } from '../lib/format';
import { useStore } from '../store/useStore';
import type { Product, Review, StoreSettings } from '../types';
import { ProductCard } from '../components/ProductCard';
import { SEO } from '../components/SEO';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    wishlistIds,
    toggleWishlist,
    addToCart,
    recentlyViewed,
    addRecentlyViewed,
  } = useStore();

  const [activeImg, setActiveImg] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50, active: false });
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'details' | 'care' | 'size' | 'shipping'>('details');
  const [validationError, setValidationError] = useState('');

  // Review form
  const [rating, setRating] = useState(5);
  const [reviewerName, setReviewerName] = useState('');
  const [reviewerEmail, setReviewerEmail] = useState('');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['product', slug],
    queryFn: () =>
      apiFetch<{ product: Product; related: Product[] }>(
        `/api/products/${encodeURIComponent(slug || '')}`
      ),
    enabled: Boolean(slug),
  });

  const product = data?.product;
  const related = data?.related || [];

  const { data: reviewsData } = useQuery({
    queryKey: ['product-reviews', product?._id],
    queryFn: () => apiFetch<{ reviews: Review[] }>(`/api/reviews/product/${product?._id}`),
    enabled: Boolean(product?._id),
  });

  const { data: settingsData } = useQuery({
    queryKey: ['store-settings'],
    queryFn: () => apiFetch<{ settings: StoreSettings }>('/api/settings'),
  });

  const enableSizeS = Boolean(settingsData?.settings?.enableSizeS);
  const visibleSizes = (product?.sizes || []).filter(
    (s) => enableSizeS || s.size.toUpperCase() !== 'S'
  );

  useEffect(() => {
    if (product) {
      setActiveImg(0);
      setQuantity(1);
      setValidationError('');
      setSelectedColor(product.colors?.[0]?.name || '');
      const allowedSizes = (product.sizes || []).filter(
        (s) => enableSizeS || s.size.toUpperCase() !== 'S'
      );
      const firstAvail =
        allowedSizes.find((s) => s.stock > 0)?.size || allowedSizes[0]?.size || '';
      setSelectedSize(firstAvail);
      addRecentlyViewed(product);
    }
  }, [product?._id, enableSizeS]);

  const reviewMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ message: string }>('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          productId: product?._id,
          customerName: reviewerName,
          customerEmail: reviewerEmail,
          rating,
          title: reviewTitle,
          comment: reviewComment,
        }),
      }),
    onSuccess: (res) => {
      setReviewMsg(res.message);
      setReviewerName('');
      setReviewerEmail('');
      setReviewTitle('');
      setReviewComment('');
      queryClient.invalidateQueries({ queryKey: ['product-reviews', product?._id] });
    },
    onError: (err) => {
      setReviewMsg(err instanceof Error ? err.message : 'Unable to submit review');
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 grid grid-cols-1 lg:grid-cols-2 gap-12 animate-pulse">
        <div className="aspect-[3/4] rounded-3xl bg-[#E8E4DE]" />
        <div className="space-y-4 py-8">
          <div className="h-4 w-32 bg-[#E8E4DE] rounded" />
          <div className="h-10 w-3/4 bg-[#E8E4DE] rounded" />
          <div className="h-6 w-40 bg-[#E8E4DE] rounded" />
          <div className="h-28 w-full bg-[#E8E4DE] rounded" />
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-serif-editorial text-4xl text-[#24201E]">Creation Not Found</h1>
        <p className="mt-3 text-sm text-[#24201E]/70">
          This piece may no longer be available in our atelier.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-block rounded-full bg-[#671F32] px-8 py-3 text-xs uppercase tracking-[0.18em] text-white"
        >
          Return to Boutique
        </Link>
      </div>
    );
  }

  const sizeStock =
    product.sizes && product.sizes.length > 0
      ? product.sizes.find((s) => s.size === selectedSize)?.stock ?? 0
      : product.stock;

  const validateAndBuildCartItem = () => {
    if (product.colors?.length > 0 && !selectedColor) {
      setValidationError('Please select a colour.');
      return null;
    }
    if (product.sizes?.length > 0 && !selectedSize) {
      setValidationError('Please select a size.');
      return null;
    }
    if (sizeStock <= 0) {
      setValidationError('Selected variant is currently out of stock.');
      return null;
    }
    if (quantity > sizeStock) {
      setValidationError(`Only ${sizeStock} unit(s) available.`);
      return null;
    }
    setValidationError('');
    return {
      productId: product._id,
      product: {
        _id: product._id,
        name: product.name,
        slug: product.slug,
        price: product.price,
        originalPrice: product.originalPrice,
        discountPercent: product.discountPercent,
        image: product.images[0]?.url || '',
        stock: sizeStock,
        category: product.category,
      },
      quantity,
      selectedColor,
      selectedSize,
    };
  };

  const handleAddToBag = () => {
    const item = validateAndBuildCartItem();
    if (item) addToCart(item);
  };

  const handleBuyNow = () => {
    const item = validateAndBuildCartItem();
    if (item) {
      addToCart(item);
      navigate('/checkout');
    }
  };

  const inWishlist = wishlistIds.includes(product._id);
  const reviews = reviewsData?.reviews || [];
  const whatsappHref = buildWhatsAppLink(
    settingsData?.settings?.whatsappNumber || '919150312075',
    `Namaste LAXMI! I would like to inquire about "${product.name}" (SKU: ${product.sku}).`
  );

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: product.images.map((i) => i.url),
    description: product.description,
    sku: product.sku,
    brand: { '@type': 'Brand', name: 'LAXMI Silks & Readymades' },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: product.price,
      availability: sizeStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <div className="bg-[#FAF8F3] pb-24">
      <SEO
        title={product.name}
        description={product.description}
        image={product.images[0]?.url}
        jsonLd={productJsonLd}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12">
        {/* Breadcrumb */}
        <nav className="mb-8 flex items-center gap-2 text-xs text-[#24201E]/60">
          <Link to="/" className="hover:text-[#671F32]">
            Home
          </Link>
          <span>/</span>
          {product.category && (
            <>
              <Link to={`/shop?category=${product.category.slug}`} className="hover:text-[#671F32]">
                {product.category.name}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="text-[#24201E] truncate">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          {/* Left: Gallery */}
          <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
            <div className="flex sm:flex-col gap-3 overflow-x-auto sm:w-20 shrink-0">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImg(idx)}
                  className={`h-24 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                    activeImg === idx ? 'border-[#671F32]' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img.url} alt={img.alt || product.name} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>

            <div
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setZoomOrigin({
                  x: ((e.clientX - rect.left) / rect.width) * 100,
                  y: ((e.clientY - rect.top) / rect.height) * 100,
                  active: true,
                });
              }}
              onMouseLeave={() => setZoomOrigin((z) => ({ ...z, active: false }))}
              className="relative flex-1 aspect-[3/4] overflow-hidden rounded-3xl bg-[#F1ECE3] cursor-zoom-in"
            >
              <AnimatePresence mode="wait">
                <motion.img
                  key={activeImg}
                  initial={{ opacity: 0.4 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0.4 }}
                  transition={{ duration: 0.3 }}
                  src={product.images[activeImg]?.url}
                  alt={product.name}
                  style={
                    zoomOrigin.active
                      ? {
                          transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                          transform: 'scale(1.45)',
                        }
                      : undefined
                  }
                  className="h-full w-full object-cover transition-transform duration-200"
                />
              </AnimatePresence>

              <button
                onClick={() => setFullscreen(true)}
                aria-label="Open fullscreen viewer"
                className="absolute bottom-4 right-4 rounded-full bg-white/90 p-2.5 text-[#24201E] shadow-md hover:bg-white"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Right: Purchase Details */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-[0.24em] text-[#671F32] font-semibold">
                  {product.category?.name}
                </span>
                <span className="text-xs text-[#24201E]/55">SKU: {product.sku}</span>
              </div>

              <h1 className="mt-2 font-serif-editorial text-3xl sm:text-4xl text-[#24201E] leading-tight">
                {product.name}
              </h1>

              {product.reviewCount > 0 && (
                <div className="mt-2 flex items-center gap-2 text-xs text-[#24201E]/75">
                  <div className="flex items-center gap-0.5">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i < Math.round(product.averageRating)
                            ? 'fill-[#C5A46D] text-[#C5A46D]'
                            : 'text-[#E8E4DE]'
                        }`}
                      />
                    ))}
                  </div>
                  <span>({product.reviewCount} verified reviews)</span>
                </div>
              )}

              <div className="mt-4 flex items-baseline gap-3">
                <span className="text-2xl font-semibold text-[#24201E]">
                  {formatINR(product.price)}
                </span>
                {product.originalPrice > product.price && (
                  <>
                    <span className="text-base text-[#24201E]/45 line-through">
                      {formatINR(product.originalPrice)}
                    </span>
                    <span className="rounded-full bg-[#671F32]/10 px-2.5 py-0.5 text-xs font-semibold text-[#671F32]">
                      Save {product.discountPercent}%
                    </span>
                  </>
                )}
              </div>
              <p className="mt-1 text-[11px] text-[#24201E]/55">Inclusive of all taxes</p>
            </div>

            <p className="text-sm text-[#24201E]/80 leading-relaxed">{product.description}</p>

            {/* Colour Selector */}
            {product.colors?.length > 0 && (
              <div>
                <div className="text-xs uppercase tracking-[0.18em] text-[#24201E]/65 mb-2.5">
                  Colour: <span className="text-[#24201E] font-semibold">{selectedColor}</span>
                  {selectedSize && (
                    <span className="ml-2 text-[11px] normal-case tracking-normal text-[#24201E]/55">
                      (for size {selectedSize})
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-3">
                  {product.colors.map((c) => {
                    const sizeEntry = product.sizes?.find((s) => s.size === selectedSize);
                    const allowedForSize =
                      !sizeEntry?.colors ||
                      sizeEntry.colors.length === 0 ||
                      sizeEntry.colors.includes(c.name);
                    return (
                      <button
                        key={c.name}
                        disabled={!allowedForSize}
                        onClick={() => {
                          setSelectedColor(c.name);
                          if (product.images[c.imageIndex]) setActiveImg(c.imageIndex);
                        }}
                        className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs transition-all ${
                          !allowedForSize
                            ? 'border-[#E8E4DE] bg-[#F6F6F6] text-[#24201E]/30 line-through cursor-not-allowed'
                            : selectedColor === c.name
                            ? 'border-[#671F32] bg-white shadow-xs font-medium'
                            : 'border-[#E8E4DE] bg-white/60 hover:border-[#671F32]'
                        }`}
                      >
                        <span
                          style={{ backgroundColor: c.hex }}
                          className="h-4 w-4 rounded-full border border-black/15"
                        />
                        <span>{c.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size & Material Selector */}
            {visibleSizes.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-[0.18em] text-[#24201E]/65">
                    Size / Option: <span className="text-[#24201E] font-semibold">{selectedSize}</span>
                  </span>
                  <button
                    onClick={() => setActiveTab('size')}
                    className="text-xs text-[#671F32] underline underline-offset-4"
                  >
                    Size Guide
                  </button>
                </div>

                {/* Stitched Sizes */}
                <div className="flex flex-wrap gap-2.5">
                  {visibleSizes
                    .filter((s) => s.size.toLowerCase() !== 'material')
                    .map((s) => (
                      <button
                        key={s.size}
                        disabled={s.stock <= 0}
                        onClick={() => {
                          setSelectedSize(s.size);
                          if (s.colors && s.colors.length > 0 && !s.colors.includes(selectedColor)) {
                            setSelectedColor(s.colors[0]);
                          }
                        }}
                        className={`flex flex-col items-center rounded-2xl border px-4 py-2 text-xs transition-colors min-w-[64px] ${
                          selectedSize === s.size
                            ? 'border-[#671F32] bg-[#671F32] text-white'
                            : s.stock <= 0
                            ? 'border-[#E8E4DE] bg-[#F6F6F6] text-[#24201E]/35 cursor-not-allowed'
                            : 'border-[#E8E4DE] bg-white text-[#24201E] hover:border-[#671F32]'
                        }`}
                      >
                        <span className={`font-semibold ${s.stock <= 0 ? 'line-through' : ''}`}>
                          {s.size}
                        </span>
                        <span
                          className={`text-[10px] mt-0.5 ${
                            selectedSize === s.size
                              ? 'text-white/85'
                              : s.stock <= 0
                              ? 'text-red-500/75'
                              : s.stock <= 5
                              ? 'text-amber-700 font-medium'
                              : 'text-[#24201E]/55'
                          }`}
                        >
                          {s.stock <= 0 ? 'Out of stock' : `${s.stock} left`}
                        </span>
                      </button>
                    ))}
                </div>

                {/* Dedicated Material Only Box */}
                {(() => {
                  const mat = visibleSizes.find((s) => s.size.toLowerCase() === 'material');
                  if (!mat) return null;
                  const isSelected = selectedSize.toLowerCase() === 'material';
                  return (
                    <button
                      type="button"
                      disabled={mat.stock <= 0}
                      onClick={() => {
                        setSelectedSize(mat.size);
                        if (mat.colors && mat.colors.length > 0 && !mat.colors.includes(selectedColor)) {
                          setSelectedColor(mat.colors[0]);
                        }
                      }}
                      className={`w-full flex items-center justify-between rounded-2xl border-2 px-4 py-3 text-left transition-all ${
                        isSelected
                          ? 'border-[#671F32] bg-[#671F32] text-white shadow-sm'
                          : mat.stock <= 0
                          ? 'border-[#E8E4DE] bg-[#F6F6F6] text-[#24201E]/40 cursor-not-allowed'
                          : 'border-[#C5A46D] bg-[#FFFDF8] text-[#24201E] hover:border-[#671F32]'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-[0.14em]">
                          Buy Material Only
                        </div>
                        <div
                          className={`text-[11px] mt-0.5 ${
                            isSelected ? 'text-white/80' : 'text-[#24201E]/60'
                          }`}
                        >
                          Unstitched Dress Material (Custom stitch your own size)
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold shrink-0 ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : mat.stock <= 0
                            ? 'bg-red-100 text-red-700'
                            : mat.stock <= 5
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-[#FAF8F3] text-[#671F32] border border-[#E8E4DE]'
                        }`}
                      >
                        {mat.stock <= 0 ? 'Out of stock' : `${mat.stock} left`}
                      </span>
                    </button>
                  );
                })()}

                <p className="text-[11px] text-[#24201E]/60">
                  Weight: {product.weightKg || 0.5} kg · Shipping: ₹{settingsData?.settings?.tnShippingPerKg ?? 70}/kg (Tamil Nadu) · ₹{settingsData?.settings?.otherShippingPerKg ?? 120}/kg (Other States)
                </p>
              </div>
            )}

            {/* Quantity & Stock */}
            <div className="flex items-center gap-5">
              <div className="inline-flex items-center rounded-full border border-[#E8E4DE] bg-white px-2 py-1">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2 text-[#24201E]/70 hover:text-[#671F32]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="px-4 text-sm font-semibold">{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, sizeStock), q + 1))}
                  className="p-2 text-[#24201E]/70 hover:text-[#671F32]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <span className="text-xs font-medium text-[#671F32]">
                {sizeStock > 0 ? `${sizeStock} in stock — Ready to dispatch` : 'Currently Sold Out'}
              </span>
            </div>

            {validationError && <p className="text-xs text-red-700 font-medium">{validationError}</p>}

            {/* CTAs */}
            <div className="space-y-3 pt-2">
              <div className="flex gap-3">
                <button
                  onClick={handleAddToBag}
                  disabled={sizeStock <= 0}
                  className="flex-1 flex items-center justify-center gap-2 rounded-full bg-[#671F32] py-4 text-xs uppercase tracking-[0.2em] font-semibold text-white hover:bg-[#3F1525] disabled:opacity-50 transition-colors"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>Add to Bag</span>
                </button>
                <button
                  onClick={() => toggleWishlist(product._id)}
                  aria-label="Wishlist"
                  className="flex h-13 w-13 items-center justify-center rounded-full border border-[#E8E4DE] bg-white hover:border-[#671F32]"
                >
                  <Heart
                    className={`h-5 w-5 ${
                      inWishlist ? 'fill-[#671F32] text-[#671F32]' : 'text-[#24201E]'
                    }`}
                  />
                </button>
              </div>

              <button
                onClick={handleBuyNow}
                disabled={sizeStock <= 0}
                className="w-full rounded-full border border-[#671F32] bg-white py-3.5 text-xs uppercase tracking-[0.2em] font-semibold text-[#671F32] hover:bg-[#671F32] hover:text-white disabled:opacity-50 transition-colors"
              >
                Buy Now
              </button>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full rounded-full bg-[#F1ECE3] py-3 text-xs uppercase tracking-[0.16em] text-[#24201E] hover:bg-[#E8E4DE] transition-colors"
              >
                <MessageCircle className="h-4 w-4 text-[#671F32]" />
                <span>Ask Stylist on WhatsApp</span>
              </a>
            </div>

            {/* Trust badges */}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#E8E4DE] text-center">
              <div className="space-y-1">
                <ShieldCheck className="h-4 w-4 mx-auto text-[#671F32]" />
                <p className="text-[11px] text-[#24201E]/75">Authentic Weave</p>
              </div>
              <div className="space-y-1">
                <Truck className="h-4 w-4 mx-auto text-[#671F32]" />
                <p className="text-[11px] text-[#24201E]/75">Insured Delivery</p>
              </div>
              <div className="space-y-1">
                <RotateCcw className="h-4 w-4 mx-auto text-[#671F32]" />
                <p className="text-[11px] text-[#24201E]/75">7-Day Returns</p>
              </div>
            </div>
          </div>
        </div>

        {/* Details Tabs */}
        <div className="mt-16 border-t border-[#E8E4DE] pt-12">
          <div className="flex flex-wrap gap-6 border-b border-[#E8E4DE] pb-3">
            {[
              { id: 'details', label: 'Fabric & Craftsmanship' },
              { id: 'care', label: 'Care Instructions' },
              { id: 'size', label: 'Size Guide' },
              { id: 'shipping', label: 'Shipping & Returns' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`pb-2 text-xs uppercase tracking-[0.2em] font-semibold transition-colors ${
                  activeTab === t.id
                    ? 'text-[#671F32] border-b-2 border-[#671F32]'
                    : 'text-[#24201E]/55 hover:text-[#24201E]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="mt-6 max-w-3xl text-sm text-[#24201E]/80 leading-relaxed">
            {activeTab === 'details' && (
              <p>{product.fabricDetails || product.description}</p>
            )}
            {activeTab === 'care' && <p>{product.careInstructions}</p>}
            {activeTab === 'size' && (
              <p>
                Sarees measure 6.2 meters in length including a 0.9m unstitched blouse piece. For
                readymade Kurtis &amp; Anarkalis: S (Bust 36&rdquo;), M (Bust 38&rdquo;), L (Bust
                40&rdquo;), XL (Bust 42&rdquo;).
              </p>
            )}
            {activeTab === 'shipping' && (
              <p>
                Complimentary insured shipping on orders above ₹2,999. Dispatched within 24–48
                business hours. Easy 7-day return or exchange on unused, unwashed items with intact
                tags.
              </p>
            )}
          </div>
        </div>

        {/* Customer Reviews */}
        <div className="mt-16 border-t border-[#E8E4DE] pt-12">
          <h2 className="font-serif-editorial text-3xl text-[#24201E]">Customer Reviews</h2>
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 space-y-4">
              {reviews.length === 0 ? (
                <p className="text-sm text-[#24201E]/65">
                  No verified reviews for this piece yet. Be the first to share your experience.
                </p>
              ) : (
                reviews.map((r) => (
                  <div key={r._id} className="rounded-2xl border border-[#E8E4DE] bg-white p-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{r.customerName}</span>
                        {r.isVerifiedPurchase && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#F1ECE3] px-2 py-0.5 text-[10px] text-[#671F32]">
                            <CheckCircle2 className="h-3 w-3" /> Verified Purchase
                          </span>
                        )}
                      </div>
                      <div className="flex gap-0.5">
                        {[...Array(r.rating)].map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-[#C5A46D] text-[#C5A46D]" />
                        ))}
                      </div>
                    </div>
                    {r.title && <h4 className="mt-2 font-medium text-sm">{r.title}</h4>}
                    <p className="mt-1 text-sm text-[#24201E]/75">{r.comment}</p>
                  </div>
                ))
              )}
            </div>

            <div className="lg:col-span-5 rounded-3xl border border-[#E8E4DE] bg-white p-6">
              <h3 className="font-serif-editorial text-2xl text-[#24201E]">Write a Review</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  reviewMutation.mutate();
                }}
                className="mt-4 space-y-4"
              >
                <div>
                  <label className="text-xs uppercase tracking-[0.16em] text-[#24201E]/65">
                    Rating
                  </label>
                  <div className="mt-1 flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" onClick={() => setRating(n)}>
                        <Star
                          className={`h-5 w-5 ${
                            n <= rating ? 'fill-[#C5A46D] text-[#C5A46D]' : 'text-[#E8E4DE]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Your Name *"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E4DE] px-4 py-2.5 text-sm"
                />
                <input
                  type="email"
                  placeholder="Order Email (optional, for Verified Purchase badge)"
                  value={reviewerEmail}
                  onChange={(e) => setReviewerEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E4DE] px-4 py-2.5 text-sm"
                />
                <input
                  type="text"
                  placeholder="Headline (optional)"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E4DE] px-4 py-2.5 text-sm"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="Share your thoughts on the weave, drape, and quality..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="w-full rounded-xl border border-[#E8E4DE] px-4 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  disabled={reviewMutation.isPending}
                  className="rounded-full bg-[#671F32] px-6 py-2.5 text-xs uppercase tracking-[0.18em] text-white"
                >
                  {reviewMutation.isPending ? 'Submitting...' : 'Submit Review'}
                </button>
                {reviewMsg && <p className="text-xs text-[#671F32]">{reviewMsg}</p>}
              </form>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <div className="mt-20">
            <h2 className="font-serif-editorial text-3xl text-[#24201E] mb-8">
              You May Also Adore
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {related.map((p, idx) => (
                <ProductCard key={p._id} product={p} index={idx} />
              ))}
            </div>
          </div>
        )}

        {/* Recently Viewed */}
        {recentlyViewed.filter((p) => p._id !== product._id).length > 0 && (
          <div className="mt-20">
            <h2 className="font-serif-editorial text-3xl text-[#24201E] mb-8">
              Recently Viewed
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {recentlyViewed
                .filter((p) => p._id !== product._id)
                .slice(0, 4)
                .map((p, idx) => (
                  <ProductCard key={p._id} product={p} index={idx} />
                ))}
            </div>
          </div>
        )}
      </div>

      {/* Sticky Mobile Add to Bag Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-between gap-4 border-t border-[#E8E4DE] bg-[#FAF8F3]/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div>
          <p className="text-xs text-[#24201E]/65 line-clamp-1">{product.name}</p>
          <p className="text-sm font-semibold text-[#24201E]">{formatINR(product.price)}</p>
        </div>
        <button
          onClick={handleAddToBag}
          disabled={sizeStock <= 0}
          className="rounded-full bg-[#671F32] px-6 py-2.5 text-xs uppercase tracking-[0.18em] text-white font-medium"
        >
          {sizeStock > 0 ? 'Add to Bag' : 'Sold Out'}
        </button>
      </div>

      {/* Fullscreen Lightbox */}
      <AnimatePresence>
        {fullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          >
            <button
              onClick={() => setFullscreen(false)}
              className="absolute top-6 right-6 rounded-full bg-white/15 p-3 text-white hover:bg-white/25"
            >
              <X className="h-6 w-6" />
            </button>
            <img
              src={product.images[activeImg]?.url}
              alt={product.name}
              className="max-h-[90vh] max-w-[90vw] rounded-2xl object-contain"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
