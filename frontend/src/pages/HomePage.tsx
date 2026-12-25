import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Star,
  CheckCircle2,
  ShieldCheck,
  Truck,
  Sparkles,
  MessageCircle,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { Category, CategoryShape, HeroSlide, Product, Review, StoreSettings } from '../types';
import { ProductSkeleton } from '../components/animations/MotionPrimitives';
import { ProductCard } from '../components/ProductCard';
import { SEO } from '../components/SEO';

const CATEGORY_SHAPE_CLASSES: Record<CategoryShape, string> = {
  circle: 'rounded-full',
  boutique_arch: 'rounded-t-full rounded-b-lg',
  rounded: 'rounded-2xl',
  square: 'rounded-none',
  arch: 'rounded-t-full rounded-b-lg',
  pill: 'rounded-[24px]',
};

const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    image: '/images/banner-festive-ethnic.jpg',
    isGraphicBanner: true,
    tag: 'Festive Ethnic Wear',
    title: 'Festive Ethnic Wear',
    subtitle: 'We know how to keep you comfortable yet stylish all day long!',
    cta: 'Shop Now',
    to: '/shop?category=ethnic-wears',
  },
  {
    image: '/images/banner-choose-fabric.jpg',
    isGraphicBanner: true,
    tag: 'Choose Your Fabric',
    title: 'Choose Your Fabric — Five fabrics, one perfect kurti',
    subtitle: 'Silk, Cotton, Linen, Georgette, Chiffon',
    cta: 'Shop the Collection',
    to: '/shop?category=kurtis',
  },
  {
    image: '/images/promo-banner.jpg',
    isGraphicBanner: false,
    tag: 'Diwali & Festive',
    title: 'Diwali & Bridal Collections',
    subtitle: 'Heirloom weaves, festive anarkalis, and ethnic wear.',
    cta: 'Shop Diwali Collections',
    to: '/shop?category=diwali-collections',
  },
];

const FAVOURITE_SLUGS = [
  'new-year-offer-collections',
  'budget-friendly',
  'coord-sets',
  'kurti-with-pant-dupatta',
  'aline-umbrella',
  'maxi-western',
  'night-wear',
  'hand-work',
  'diwali-collections',
  'own-brand',
  'bottom-wear-dupattas',
  'plus-size',
  'silk-sarees',
  'wedding-collection',
];

function HorizontalProductRow({
  title,
  viewAllTo,
  products,
  isLoading,
  isBestSeller = false,
}: {
  title: string;
  viewAllTo: string;
  products: Product[];
  isLoading?: boolean;
  isBestSeller?: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  if (!isLoading && products.length === 0) return null;

  const scrollByAmount = (dir: number) => {
    scrollRef.current?.scrollBy({ left: dir * 360, behavior: 'smooth' });
  };

  return (
    <section className="py-6 sm:py-8 bg-white border-b border-[#F2F2F2]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="text-base sm:text-xl font-semibold tracking-tight text-[#111111]">
            {title}
          </h2>
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1">
              <button
                onClick={() => scrollByAmount(-1)}
                aria-label={`Scroll ${title} left`}
                className="rounded-full border border-[#EAEAEA] p-1 text-[#111111] hover:border-[#671F32]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => scrollByAmount(1)}
                aria-label={`Scroll ${title} right`}
                className="rounded-full border border-[#EAEAEA] p-1 text-[#111111] hover:border-[#671F32]"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <Link
              to={viewAllTo}
              className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.12em] font-semibold text-[#671F32] hover:underline underline-offset-4 shrink-0"
            >
              <span>View all</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>

        {isLoading ? (
          <div className="flex gap-3 overflow-x-auto no-scrollbar">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="w-[155px] sm:w-[180px] md:w-[195px] shrink-0">
                <ProductSkeleton />
              </div>
            ))}
          </div>
        ) : (
          <div
            ref={scrollRef}
            className="flex gap-3 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1"
          >
            {products.map((product, idx) => (
              <div
                key={product._id}
                className="w-[155px] sm:w-[178px] md:w-[190px] lg:w-[202px] snap-start shrink-0"
              >
                <ProductCard product={product} index={idx} isBestSeller={isBestSeller} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function HomePage() {
  const [slideIdx, setSlideIdx] = useState(0);
  const [selectedCatSlug, setSelectedCatSlug] = useState('all');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<{
    type: 'idle' | 'loading' | 'success' | 'error';
    message?: string;
  }>({ type: 'idle' });

  const { data: settingsData } = useQuery({
    queryKey: ['store-settings'],
    queryFn: () => apiFetch<{ settings: StoreSettings }>('/api/settings'),
    staleTime: 1000 * 15,
    refetchOnWindowFocus: true,
  });

  const apiBase = import.meta.env.VITE_API_URL || '';
  const resolveSlideImage = (url: string) => {
    if (!url) return '';
    if (url.startsWith('/uploads') || url.startsWith('/api/media')) {
      return `${apiBase}${url}`;
    }
    if (apiBase) {
      const localMatch = url.match(/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(\/(?:api\/media|uploads)\/.*)$/);
      if (localMatch) return `${apiBase}${localMatch[1]}`;
    }
    return url;
  };

  const heroSlides =
    settingsData?.settings?.heroSlides && settingsData.settings.heroSlides.length > 0
      ? settingsData.settings.heroSlides
      : DEFAULT_HERO_SLIDES;

  const catShapeClass =
    CATEGORY_SHAPE_CLASSES[settingsData?.settings?.categoryShape || 'circle'] || 'rounded-full';

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((i) => (i + 1) % heroSlides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ categories: Category[] }>('/api/categories'),
  });

  const { data: allProductsData, isLoading: allLoading } = useQuery({
    queryKey: ['home-all-products'],
    queryFn: () => apiFetch<{ products: Product[] }>('/api/products?limit=100'),
  });

  const { data: newArrivalsData, isLoading: arrivalsLoading } = useQuery({
    queryKey: ['new-arrivals'],
    queryFn: () => apiFetch<{ products: Product[] }>('/api/products?isNewArrival=true&limit=16'),
  });

  const { data: bestSellersData } = useQuery({
    queryKey: ['best-sellers'],
    queryFn: () => apiFetch<{ products: Product[] }>('/api/products?bestSellers=true&limit=16'),
  });

  const { data: reviewsData } = useQuery({
    queryKey: ['featured-reviews'],
    queryFn: () => apiFetch<{ reviews: Review[] }>('/api/reviews/featured'),
  });

  const { data: screenshotsData } = useQuery({
    queryKey: ['review-screenshots'],
    queryFn: () =>
      apiFetch<{
        screenshots: Array<{
          _id: string;
          imageUrl: string;
          customerName: string;
          caption: string;
        }>;
      }>('/api/reviews/screenshots'),
  });

  const categories = catData?.categories || [];
  const favouriteCategories = [...categories].sort((a, b) => {
    const ia = FAVOURITE_SLUGS.indexOf(a.slug);
    const ib = FAVOURITE_SLUGS.indexOf(b.slug);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  const allProducts = allProductsData?.products || [];
  const byCategory = (slug: string) =>
    allProducts.filter((p) => p.category?.slug === slug);

  const newYearProducts = byCategory('new-year-offer-collections');
  const diwaliProducts = byCategory('diwali-collections');
  const maxiNightiesProducts = byCategory('maxi-nighties');
  const bottomWearProducts = byCategory('bottom-wear-dupattas');
  const kurtiSetProducts = byCategory('kurti-with-pant-dupatta');
  const feedingProducts = byCategory('feeding-collections');

  const explicitSlugs = new Set([
    'new-year-offer-collections',
    'diwali-collections',
    'maxi-nighties',
    'bottom-wear-dupattas',
    'kurti-with-pant-dupatta',
    'feeding-collections',
  ]);

  // Any other categories that have products (including newly added admin categories!)
  const dynamicOtherCategories = categories
    .filter((c) => c.isFeatured !== false && !explicitSlugs.has(c.slug) && byCategory(c.slug).length > 0)
    .sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99));

  const newArrivals = newArrivalsData?.products || [];
  const realBestSellers = bestSellersData?.products || [];
  const bestSellerDisplay =
    realBestSellers.length > 0
      ? realBestSellers
      : allProducts.filter((p) => p.isFeatured);

  const categoryFilteredProducts =
    selectedCatSlug === 'all' ? allProducts : byCategory(selectedCatSlug);

  const reviews = reviewsData?.reviews || [];
  const screenshots = screenshotsData?.screenshots || [];
  const activeSlide = heroSlides[slideIdx % heroSlides.length] || heroSlides[0];

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterStatus({ type: 'loading' });
    try {
      const res = await apiFetch<{ message: string }>('/api/newsletter/subscribe', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail }),
      });
      setNewsletterStatus({ type: 'success', message: res.message });
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to subscribe right now.',
      });
    }
  };

  return (
    <div className="bg-white text-[#111111]">
      <SEO
        title="LAXMI Silks & Readymades — Indian Ethnic Fashion Boutique"
        description="Shop New Year offers, Diwali collections, pure silk sarees, kurtis with pant & dupatta, maxi nighties, bottom wear, and feeding collections."
        image="/images/hero-laxmi-banner.jpg"
      />

      {/* 1. HERO BANNER SLIDER (Uniform fixed size for every slide; graphic banners use object-contain so nothing crops) */}
      <section className="relative w-full aspect-[16/9] sm:aspect-[21/9] max-h-[560px] overflow-hidden bg-[#3F1525]">
        {activeSlide.isGraphicBanner ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={slideIdx}
              initial={{ opacity: 0.45 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0.45 }}
              transition={{ duration: 0.55 }}
              className="absolute inset-0"
            >
              <Link to={activeSlide.to} aria-label={activeSlide.title} className="block h-full w-full">
                <img
                  src={resolveSlideImage(activeSlide.image)}
                  alt={activeSlide.title}
                  className="h-full w-full object-contain mx-auto block"
                />
              </Link>
            </motion.div>
          </AnimatePresence>
        ) : (
          <>
            <AnimatePresence mode="wait">
              <motion.div
                key={slideIdx}
                initial={{ opacity: 0.45 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0.45 }}
                transition={{ duration: 0.55 }}
                className="absolute inset-0"
              >
                <img
                  src={resolveSlideImage(activeSlide.image)}
                  alt={activeSlide.title}
                  className="h-full w-full object-cover object-top"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
              </motion.div>
            </AnimatePresence>

            <div className="relative z-10 mx-auto flex h-full max-w-7xl items-end pb-8 sm:pb-12 px-4 sm:px-6 lg:px-8">
              <div className="max-w-xl text-white space-y-2">
                <span className="inline-block rounded bg-white/15 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.2em] text-[#C5A46D] backdrop-blur-xs">
                  {activeSlide.tag}
                </span>
                <h1 className="text-2xl sm:text-4xl font-semibold leading-tight">
                  {activeSlide.title}
                </h1>
                <p className="text-xs sm:text-sm text-white/85">{activeSlide.subtitle}</p>
                <div className="pt-1">
                  <Link
                    to={activeSlide.to}
                    className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] font-semibold text-[#111111] hover:bg-[#671F32] hover:text-white transition-colors"
                  >
                    <span>{activeSlide.cta}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </>
        )}

        <button
          onClick={() => setSlideIdx((i) => (i - 1 + heroSlides.length) % heroSlides.length)}
          aria-label="Previous slide"
          className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 h-9 w-9 items-center justify-center rounded-full bg-white/85 text-[#111111] hover:bg-white shadow"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          onClick={() => setSlideIdx((i) => (i + 1) % heroSlides.length)}
          aria-label="Next slide"
          className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 h-9 w-9 items-center justify-center rounded-full bg-white/85 text-[#111111] hover:bg-white shadow"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex gap-1.5 rounded-full bg-black/25 px-2.5 py-1 backdrop-blur-xs">
          {heroSlides.map((_, i) => (
            <button
              key={i}
              onClick={() => setSlideIdx(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                i === slideIdx ? 'w-5 bg-[#C5A46D]' : 'w-1.5 bg-white/55'
              }`}
            />
          ))}
        </div>
      </section>

      {/* 2. SHOP BY FAVOURITE COLLECTIONS */}
      {settingsData?.settings?.categoryShape === 'boutique_arch' ? (
        <section className="py-8 sm:py-10 bg-[#FAF4EE] border-b border-[#EADFD4]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-center mb-6">
              <div className="inline-flex items-center gap-3">
                <span className="hidden sm:inline-block h-[1px] w-10 bg-[#C5A46D]" />
                <h2 className="rounded-full bg-[#671F32] px-6 py-1.5 text-sm sm:text-base font-medium text-white shadow-xs">
                  Our Best Collections
                </h2>
                <span className="hidden sm:inline-block h-[1px] w-10 bg-[#C5A46D]" />
              </div>
            </div>

            <div className="flex gap-3.5 sm:gap-5 overflow-x-auto no-scrollbar pb-2">
              {favouriteCategories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/shop?category=${cat.slug}`}
                  className="group flex flex-col items-center shrink-0 w-[112px] sm:w-[136px] text-center"
                >
                  <div className="w-full rounded-t-[80px] rounded-b-xl border border-[#DFC7B0] bg-white p-1.5 shadow-2xs overflow-hidden">
                    <img
                      src={cat.image}
                      alt={cat.name}
                      loading="lazy"
                      className="aspect-[4/5] w-full rounded-t-[74px] rounded-b-lg object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <span className="-mt-3.5 z-10 rounded-full bg-[#671F32] px-3 py-1 text-[10px] sm:text-[11px] font-medium text-white shadow group-hover:bg-[#3F1525] transition-colors line-clamp-1 max-w-[95%]">
                    {cat.name}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <section className="py-6 sm:py-8 bg-white border-b border-[#EAEAEA]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base sm:text-xl font-semibold text-[#111111]">
                Shop by Favourite Collections
              </h2>
              <Link
                to="/shop"
                className="text-[11px] uppercase tracking-[0.12em] text-[#671F32] font-semibold hover:underline"
              >
                View all
              </Link>
            </div>

            <div className="flex gap-3.5 sm:gap-5 overflow-x-auto no-scrollbar pb-1">
              {favouriteCategories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/shop?category=${cat.slug}`}
                  className="group flex flex-col items-center shrink-0 w-16 sm:w-20 text-center"
                >
                  <div className={`h-16 w-16 sm:h-20 sm:w-20 ${catShapeClass} p-[2px] border-2 border-[#671F32]/75 group-hover:border-[#C5A46D] transition-colors overflow-hidden`}>
                    <img
                      src={cat.image}
                      alt={cat.name}
                      loading="lazy"
                      className={`h-full w-full ${catShapeClass} object-cover object-top transition-transform duration-500 group-hover:scale-108`}
                    />
                  </div>
                  <span className="mt-1.5 text-[10px] sm:text-[11px] font-medium text-[#111111] group-hover:text-[#671F32] line-clamp-2 leading-tight">
                    {cat.name}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. NEW YEAR OFFER COLLECTIONS */}
      <HorizontalProductRow
        title="New Year Offer Collections"
        viewAllTo="/shop?category=new-year-offer-collections"
        products={newYearProducts}
        isLoading={allLoading}
      />

      {/* 4. DIWALI COLLECTIONS */}
      <HorizontalProductRow
        title="Diwali Collections"
        viewAllTo="/shop?category=diwali-collections"
        products={diwaliProducts}
        isLoading={allLoading}
      />

      {/* 5. NEW ARRIVALS */}
      <HorizontalProductRow
        title="New Arrivals"
        viewAllTo="/shop?isNewArrival=true"
        products={newArrivals}
        isLoading={arrivalsLoading}
      />

      {/* 6. BEST SELLER */}
      <HorizontalProductRow
        title="Best Seller"
        viewAllTo="/shop?sort=popularity"
        products={bestSellerDisplay}
        isBestSeller={realBestSellers.length > 0}
      />

      {/* 7. MAXI NIGHTIES */}
      <HorizontalProductRow
        title="Maxi Nighties"
        viewAllTo="/shop?category=maxi-nighties"
        products={maxiNightiesProducts}
      />

      {/* 8. SHOP BY CATEGORY (Filterable + View All) */}
      <section className="py-8 sm:py-10 bg-[#F6F6F6]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <h2 className="text-base sm:text-xl font-semibold text-[#111111]">Shop by Category</h2>
            <Link
              to={
                selectedCatSlug === 'all' ? '/shop' : `/shop?category=${selectedCatSlug}`
              }
              className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.12em] font-semibold text-[#671F32] hover:underline"
            >
              <span>View all</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-4">
            <button
              onClick={() => setSelectedCatSlug('all')}
              className={`rounded-full px-3.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                selectedCatSlug === 'all'
                  ? 'bg-[#671F32] text-white'
                  : 'bg-white border border-[#EAEAEA] text-[#111111] hover:border-[#671F32]'
              }`}
            >
              All
            </button>
            {favouriteCategories.map((cat) => (
              <button
                key={cat._id}
                onClick={() => setSelectedCatSlug(cat.slug)}
                className={`rounded-full px-3.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                  selectedCatSlug === cat.slug
                    ? 'bg-[#671F32] text-white'
                    : 'bg-white border border-[#EAEAEA] text-[#111111] hover:border-[#671F32]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex gap-3 sm:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
            {(categoryFilteredProducts.length > 0 ? categoryFilteredProducts : allProducts)
              .slice(0, 12)
              .map((product, idx) => (
                <div
                  key={product._id}
                  className="w-[155px] sm:w-[178px] md:w-[190px] lg:w-[202px] snap-start shrink-0"
                >
                  <ProductCard product={product} index={idx} />
                </div>
              ))}
          </div>
        </div>
      </section>

      {/* 9. BOTTOM WEAR & DUPATTAS */}
      <HorizontalProductRow
        title="Bottom Wear & Dupattas"
        viewAllTo="/shop?category=bottom-wear-dupattas"
        products={bottomWearProducts}
      />

      {/* 10. KURTI WITH PANTS & DUPATTAS */}
      <HorizontalProductRow
        title="Kurti with Pants & Dupattas"
        viewAllTo="/shop?category=kurti-with-pant-dupatta"
        products={kurtiSetProducts}
      />

      {/* DYNAMIC ROWS FOR ALL OTHER CATEGORIES (Including any newly created in Admin!) */}
      {dynamicOtherCategories.map((cat) => (
        <HorizontalProductRow
          key={cat._id}
          title={cat.name}
          viewAllTo={`/shop?category=${cat.slug}`}
          products={byCategory(cat.slug)}
        />
      ))}

      {/* 11. PICK YOUR STYLES */}
      <section className="py-8 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-2xl bg-[#111111]">
            <img
              src="/images/signature-campaign.jpg"
              alt="Pick Your Styles"
              loading="lazy"
              className="h-52 sm:h-72 w-full object-cover object-top opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent flex items-center px-6 sm:px-12">
              <div className="max-w-md text-white space-y-2.5">
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#C5A46D]">
                  Curated Wardrobe
                </span>
                <h2 className="text-2xl sm:text-4xl font-semibold">Pick Your Styles</h2>
                <p className="text-xs sm:text-sm text-white/85">
                  Explore pure silk sarees, handwork ensembles, and everyday ethnic favorites.
                </p>
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-xs uppercase tracking-[0.16em] font-semibold text-[#111111] hover:bg-[#671F32] hover:text-white transition-colors"
                >
                  <span>Shop Now</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 12. FEEDING COLLECTIONS */}
      <HorizontalProductRow
        title="Feeding Collections"
        viewAllTo="/shop?category=feeding-collections"
        products={feedingProducts}
      />

      {/* 12B. HERITAGE ARCH SHOWCASE (Matching Reference Boutique Design) */}
      <section className="relative overflow-hidden bg-[#531926] text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              'radial-gradient(#C5A46D 1px, transparent 1px), radial-gradient(#C5A46D 1px, #531926 1px)',
            backgroundSize: '28px 28px',
            backgroundPosition: '0 0, 14px 14px',
          }}
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Editorial Copy & CTAs */}
            <div className="lg:col-span-5 text-center lg:text-left space-y-5">
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-2 text-[10px] sm:text-xs uppercase tracking-[0.2em] text-[#E6D4A7]">
                <span>◆ Silk Sarees</span>
                <span>◆ Designer Wear</span>
                <span>◆ Bridal Blouses</span>
              </div>

              <h2 className="text-3xl sm:text-5xl font-semibold leading-tight text-white">
                Elegance Woven in Tradition
              </h2>
              <p className="text-xs sm:text-sm text-white/80 max-w-md mx-auto lg:mx-0 leading-relaxed">
                Discover heirloom Kanjeevarams, luminous Banarasi silks, and handcrafted bridal
                ensembles curated for life&rsquo;s grandest celebrations.
              </p>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
                <Link
                  to="/shop"
                  className="rounded-sm bg-[#D4B475] px-6 py-3 text-[11px] uppercase tracking-[0.18em] font-semibold text-[#111111] hover:bg-white transition-colors"
                >
                  Explore Collection
                </Link>
                <Link
                  to="/shop?category=silk-sarees"
                  className="rounded-sm border border-[#D4B475]/70 px-6 py-3 text-[11px] uppercase tracking-[0.18em] font-semibold text-[#F5EBD6] hover:bg-[#D4B475] hover:text-[#111111] transition-colors"
                >
                  Shop Sarees
                </Link>
              </div>
            </div>

            {/* Temple Arch Frame + Overlapping Inset + Gold Badge */}
            <div className="lg:col-span-7 flex justify-center">
              <div className="relative w-full max-w-[360px] sm:max-w-[420px] pb-6 pl-4 sm:pl-8">
                <div className="relative overflow-hidden rounded-t-full border-2 border-[#C5A46D] bg-[#184737] p-1.5 shadow-2xl">
                  <div className="overflow-hidden rounded-t-full">
                    <img
                      src="/images/cat-silk-sarees.jpg"
                      alt="LAXMI Heritage Silk Collection"
                      loading="lazy"
                      className="aspect-[3/4] w-full object-cover object-top"
                    />
                  </div>
                </div>

                {/* Overlapping Bottom-Left Bridal Inset */}
                <Link
                  to="/shop?category=wedding-collection"
                  className="absolute bottom-0 left-0 z-20 w-28 sm:w-36 overflow-hidden border-2 border-[#C5A46D] bg-[#3F1525] shadow-2xl transition-transform hover:scale-105"
                >
                  <img
                    src="/images/cat-wedding.jpg"
                    alt="Bridal Trousseau"
                    loading="lazy"
                    className="aspect-[3/4] w-full object-cover object-top"
                  />
                </Link>

                {/* Gold Silk Collection Pill */}
                <Link
                  to="/shop?category=silk-sarees"
                  className="absolute bottom-14 -right-1 sm:right-2 z-20 bg-[#D4B475] px-4 py-2 text-[10px] sm:text-xs uppercase tracking-[0.2em] font-semibold text-[#111111] shadow-lg hover:bg-white transition-colors"
                >
                  Silk Collection
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Emerald Green Bottom Marquee Strip */}
        <div className="overflow-hidden bg-[#184737] border-t border-[#C5A46D]/40 py-2.5 text-[#E6D4A7]">
          <div className="animate-marquee flex items-center gap-8 whitespace-nowrap text-[10px] sm:text-[11px] uppercase tracking-[0.22em]">
            {[
              '◆ Premium Ethnic Wear',
              '◆ Personalised Styling',
              '◆ Authentic Handloom Silk',
              '◆ Bridal & Festive Couture',
              '◆ Premium Ethnic Wear',
              '◆ Personalised Styling',
              '◆ Authentic Handloom Silk',
              '◆ Bridal & Festive Couture',
            ].map((txt, i) => (
              <span key={i}>{txt}</span>
            ))}
          </div>
        </div>
      </section>

      {/* 13. CUSTOMER REVIEWS (Uploaded Screenshots + Verified Reviews) */}
      <section className="py-10 bg-[#F6F6F6] border-y border-[#EAEAEA]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-5">
            <h2 className="text-lg sm:text-2xl font-semibold text-[#111111]">Customer Reviews</h2>
            <p className="text-xs text-[#111111]/60 mt-0.5">
              Real feedback &amp; review screenshots from our patrons
            </p>
          </div>

          {screenshots.length > 0 && (
            <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-4 mb-5">
              {screenshots.map((sc) => (
                <div
                  key={sc._id}
                  className="w-[170px] sm:w-[200px] shrink-0 rounded-xl border border-[#EAEAEA] bg-white overflow-hidden shadow-2xs"
                >
                  <img
                    src={sc.imageUrl}
                    alt={sc.customerName}
                    loading="lazy"
                    className="aspect-[3/4] w-full object-cover"
                  />
                  <div className="p-2.5">
                    <div className="flex items-center gap-1 text-xs font-semibold text-[#111111]">
                      <span className="truncate">{sc.customerName}</span>
                      <CheckCircle2 className="h-3 w-3 text-[#671F32] shrink-0" />
                    </div>
                    {sc.caption && (
                      <p className="text-[11px] text-[#111111]/65 mt-0.5 line-clamp-2">
                        {sc.caption}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {reviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {reviews.slice(0, 3).map((r) => (
                <div
                  key={r._id}
                  className="rounded-xl border border-[#EAEAEA] bg-white p-4 space-y-2"
                >
                  <div className="flex gap-0.5">
                    {[...Array(r.rating)].map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-[#C5A46D] text-[#C5A46D]" />
                    ))}
                  </div>
                  <p className="text-xs sm:text-sm text-[#111111]/80 line-clamp-3">
                    &ldquo;{r.comment}&rdquo;
                  </p>
                  <div className="flex items-center gap-1.5 text-xs font-semibold pt-1">
                    <span>{r.customerName}</span>
                    {r.isVerifiedPurchase && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#671F32]" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            screenshots.length === 0 && (
              <div className="rounded-xl border border-[#EAEAEA] bg-white p-6 text-center">
                <p className="text-xs sm:text-sm text-[#111111]/70">
                  Verified customer review screenshots and ratings will appear here as patrons
                  share their feedback.
                </p>
              </div>
            )
          )}
        </div>
      </section>

      {/* TRUST STRIP & NEWSLETTER */}
      <section className="py-8 bg-white border-b border-[#EAEAEA]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-2 lg:grid-cols-4 gap-4 text-center">
          {[
            { icon: Sparkles, title: 'Pure Handloom Quality', sub: 'Authentic silk & zari weaves' },
            { icon: Truck, title: 'Free Shipping Above ₹2,999', sub: 'Fast Pan-India dispatch' },
            { icon: ShieldCheck, title: 'Cash on Delivery', sub: 'Pay safely at your doorstep' },
            { icon: MessageCircle, title: 'WhatsApp Styling Help', sub: 'Direct boutique concierge' },
          ].map((item) => (
            <div key={item.title} className="flex flex-col items-center space-y-1 p-2.5">
              <item.icon className="h-5 w-5 text-[#671F32]" />
              <h3 className="text-xs sm:text-sm font-semibold text-[#111111]">{item.title}</h3>
              <p className="text-[11px] text-[#111111]/60">{item.sub}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="py-10 bg-[#F6F6F6]">
        <div className="mx-auto max-w-xl px-4 text-center">
          <h2 className="text-lg sm:text-2xl font-semibold text-[#111111]">
            Join the LAXMI Boutique List
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#111111]/65">
            Get updates on new arrivals, festive offers, and limited-edition weaves.
          </p>
          <form onSubmit={handleNewsletterSubmit} className="mt-4 flex gap-2">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email"
              className="flex-1 rounded-lg border border-[#EAEAEA] bg-white px-4 py-2 text-sm focus:border-[#671F32] focus:outline-none"
            />
            <button
              type="submit"
              disabled={newsletterStatus.type === 'loading'}
              className="rounded-lg bg-[#111111] px-5 py-2 text-xs uppercase tracking-wider font-semibold text-white hover:bg-[#671F32] transition-colors"
            >
              Subscribe
            </button>
          </form>
          {newsletterStatus.message && (
            <p
              className={`mt-2 text-xs ${
                newsletterStatus.type === 'error' ? 'text-red-700' : 'text-[#671F32] font-medium'
              }`}
            >
              {newsletterStatus.message}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
