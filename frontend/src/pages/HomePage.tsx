import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Sparkles,
  Award,
  HeartHandshake,
  Gem,
  Instagram,
  Star,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { Category, Collection, Product, Review, StoreSettings } from '../types';
import {
  AnimatedCounter,
  MagneticButton,
  ProductSkeleton,
  RevealOnScroll,
  SplitText,
} from '../components/animations/MotionPrimitives';
import { ProductCard } from '../components/ProductCard';
import { SEO } from '../components/SEO';

gsap.registerPlugin(ScrollTrigger);

export function HomePage() {
  const heroRef = useRef<HTMLDivElement>(null);
  const campaignRef = useRef<HTMLDivElement>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<{
    type: 'idle' | 'loading' | 'success' | 'error';
    message?: string;
  }>({ type: 'idle' });
  const [reviewIdx, setReviewIdx] = useState(0);

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImgY = useTransform(heroScroll, [0, 1], ['0%', '18%']);
  const heroOpacity = useTransform(heroScroll, [0, 0.85], [1, 0.25]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (campaignRef.current) {
        gsap.fromTo(
          campaignRef.current.querySelector('.campaign-parallax-img'),
          { yPercent: -8, scale: 1.08 },
          {
            yPercent: 8,
            scale: 1.02,
            ease: 'none',
            scrollTrigger: {
              trigger: campaignRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }
    });
    return () => ctx.revert();
  }, []);

  const { data: catData, isLoading: catLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ categories: Category[] }>('/api/categories'),
  });

  const { data: newArrivalsData, isLoading: arrivalsLoading } = useQuery({
    queryKey: ['new-arrivals'],
    queryFn: () => apiFetch<{ products: Product[] }>('/api/products?isNewArrival=true&limit=8'),
  });

  const { data: bestSellersData } = useQuery({
    queryKey: ['best-sellers'],
    queryFn: () => apiFetch<{ products: Product[] }>('/api/products?bestSellers=true&limit=4'),
  });

  const { data: featuredData } = useQuery({
    queryKey: ['featured-products'],
    queryFn: () => apiFetch<{ products: Product[] }>('/api/products?isFeatured=true&limit=4'),
  });

  const { data: collectionsData } = useQuery({
    queryKey: ['collections'],
    queryFn: () => apiFetch<{ collections: Collection[] }>('/api/collections'),
  });

  const { data: reviewsData } = useQuery({
    queryKey: ['featured-reviews'],
    queryFn: () => apiFetch<{ reviews: Review[] }>('/api/reviews/featured'),
  });

  const { data: settingsData } = useQuery({
    queryKey: ['store-settings'],
    queryFn: () => apiFetch<{ settings: StoreSettings }>('/api/settings'),
  });

  const categories = catData?.categories || [];
  const newArrivals = newArrivalsData?.products || [];
  const realBestSellers = bestSellersData?.products || [];
  const featuredProducts = featuredData?.products || [];
  const collections = collectionsData?.collections || [];
  const reviews = reviewsData?.reviews || [];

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
    <div className="overflow-x-hidden bg-[#FAF8F3]">
      <SEO
        title="LAXMI Silks & Readymades — Elegance Woven Into Every Moment"
        description="Discover timeless Kanjeevaram silk sarees, handloom weaves, and thoughtfully curated Indian ethnic wear at LAXMI Silks & Readymades."
        image="/images/hero-saree.jpg"
      />

      {/* SECTION 3: CINEMATIC HERO */}
      <section
        ref={heroRef}
        className="relative min-h-[94vh] flex items-end pb-16 sm:pb-24 pt-32 overflow-hidden bg-[#24201E]"
      >
        <motion.div
          style={{ y: heroImgY, opacity: heroOpacity }}
          className="absolute inset-0 z-0"
        >
          <motion.img
            initial={{ scale: 1.12, opacity: 0.7 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
            src="/images/hero-saree.jpg"
            alt="LAXMI Silks & Readymades Bridal Kanjeevaram Editorial"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#24201E]/85 via-[#24201E]/35 to-[#24201E]/45" />
        </motion.div>

        {/* Floating Gold Decorative Ornaments */}
        <motion.div
          animate={{ y: [0, -14, 0], rotate: [0, 3, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute top-28 right-10 hidden lg:block h-44 w-44 rounded-full border border-[#C5A46D]/30"
        />
        <motion.div
          animate={{ y: [0, 12, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute top-36 right-16 hidden lg:block h-28 w-28 rounded-full border border-[#C5A46D]/20"
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.15 }}
              className="inline-flex items-center gap-2 rounded-full border border-[#C5A46D]/50 bg-[#24201E]/45 px-4 py-1.5 backdrop-blur-md"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#C5A46D]" />
              <span className="text-[11px] uppercase tracking-[0.26em] text-[#C5A46D]">
                Heritage Couture Atelier
              </span>
            </motion.div>

            <h1 className="mt-6 font-serif-editorial text-4xl sm:text-6xl lg:text-7xl font-normal leading-[1.06] text-white">
              <SplitText text="Elegance Woven Into Every Moment." delay={0.25} />
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.65 }}
              className="mt-6 max-w-xl text-base sm:text-lg text-[#FAF8F3]/85 leading-relaxed font-light"
            >
              Discover timeless silk sarees and thoughtfully curated ethnic wear, crafted for every
              celebration and every beautiful day.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.85 }}
              className="mt-9 flex flex-wrap items-center gap-4"
            >
              <Link to="/shop">
                <MagneticButton className="group inline-flex items-center gap-3 rounded-full bg-[#C5A46D] px-8 py-4 text-xs uppercase tracking-[0.2em] font-semibold text-[#24201E] shadow-xl transition-colors hover:bg-white">
                  <span>Explore Collection</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </MagneticButton>
              </Link>
              <Link
                to="/story"
                className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/10 px-7 py-4 text-xs uppercase tracking-[0.2em] font-medium text-white backdrop-blur-xs transition-colors hover:bg-white hover:text-[#24201E]"
              >
                Discover Our Story
              </Link>
            </motion.div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 hidden sm:flex flex-col items-center gap-2 text-white/60"
        >
          <span className="text-[10px] uppercase tracking-[0.28em]">Scroll</span>
          <div className="h-7 w-[1px] bg-gradient-to-b from-[#C5A46D] to-transparent" />
        </motion.div>
      </section>

      {/* SECTION 4: BRAND INTRODUCTION */}
      <section className="relative py-20 sm:py-28 bg-[#FAF8F3]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, clipPath: 'inset(10% 0 10% 0)' }}
              whileInView={{ opacity: 1, clipPath: 'inset(0% 0 0% 0)' }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 relative"
            >
              <div className="relative overflow-hidden rounded-t-[180px] rounded-b-3xl bg-[#F1ECE3] shadow-xl">
                <img
                  src="/images/brand-story.jpg"
                  alt="Woven Banarasi Silk Heritage"
                  loading="lazy"
                  className="aspect-[4/5] w-full object-cover transition-transform duration-700 hover:scale-105"
                />
              </div>
              <div className="absolute -bottom-6 -right-4 sm:right-6 rounded-2xl bg-[#3F1525] px-6 py-5 text-[#FAF8F3] shadow-xl border border-[#C5A46D]/40">
                <div className="font-serif-editorial text-3xl text-[#C5A46D]">100%</div>
                <div className="text-[11px] uppercase tracking-[0.2em] text-[#FAF8F3]/80">
                  Authentic Handloom Silk
                </div>
              </div>
            </motion.div>

            <RevealOnScroll className="lg:col-span-6 space-y-6" delay={0.15}>
              <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
                The LAXMI Heritage
              </span>
              <h2 className="font-serif-editorial text-4xl sm:text-5xl leading-[1.12] text-[#24201E]">
                More Than Fashion. A Celebration of Tradition.
              </h2>
              <p className="text-base text-[#24201E]/75 leading-relaxed">
                Every weave at LAXMI Silks &amp; Readymades carries generations of artisanal mastery.
                From temple-town Kanjeevaram looms to luminous Banarasi brocades and tailored
                contemporary silhouettes, we curate pieces meant to be worn, treasured, and passed down.
              </p>
              <p className="text-base text-[#24201E]/75 leading-relaxed">
                We partner directly with master weavers and ateliers so every drape feels as
                extraordinary as the occasion it graces.
              </p>

              <div className="pt-2">
                <Link to="/story">
                  <MagneticButton className="inline-flex items-center gap-3 rounded-full bg-[#671F32] px-8 py-3.5 text-xs uppercase tracking-[0.2em] font-medium text-white hover:bg-[#3F1525] transition-colors">
                    <span>Explore LAXMI</span>
                    <ArrowRight className="h-4 w-4" />
                  </MagneticButton>
                </Link>
              </div>
            </RevealOnScroll>
          </div>
        </div>
      </section>

      {/* SECTION 5: SHOP BY CATEGORY (Asymmetrical Editorial Grid) */}
      <section className="py-20 sm:py-24 bg-[#F1ECE3]/65">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
                Curated Wardrobes
              </span>
              <h2 className="mt-2 font-serif-editorial text-4xl sm:text-5xl text-[#24201E]">
                Shop by Category
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#671F32] font-semibold hover:gap-3 transition-all"
            >
              <span>View All Categories</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {catLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <ProductSkeleton key={i} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {categories.map((cat, idx) => {
                const isTall = idx === 0 || idx === 3 || idx === 4 || idx === 7;
                return (
                  <motion.div
                    key={cat._id}
                    initial={{ opacity: 0, y: 26 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{ duration: 0.65, delay: idx * 0.05 }}
                    className={idx === 0 || idx === 5 ? 'lg:row-span-1' : ''}
                  >
                    <Link
                      to={`/shop?category=${cat.slug}`}
                      className={`group relative block overflow-hidden rounded-3xl bg-[#E8E4DE] ${
                        isTall ? 'aspect-[3/4]' : 'aspect-[4/4.6]'
                      }`}
                    >
                      <img
                        src={cat.image}
                        alt={cat.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-108"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#24201E]/85 via-[#24201E]/20 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                        <h3 className="font-serif-editorial text-2xl sm:text-3xl leading-tight">
                          {cat.name}
                        </h3>
                        <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[#C5A46D] group-hover:gap-3 transition-all">
                          <span>Explore</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 6: NEW ARRIVALS */}
      <section className="py-20 sm:py-28 bg-[#FAF8F3]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
                Just Unveiled
              </span>
              <h2 className="mt-2 font-serif-editorial text-4xl sm:text-5xl text-[#24201E]">
                Fresh Arrivals. Timeless Beauty.
              </h2>
            </div>
            <Link
              to="/shop?isNewArrival=true"
              className="inline-flex items-center gap-2 rounded-full border border-[#671F32]/30 px-6 py-2.5 text-xs uppercase tracking-[0.18em] text-[#671F32] hover:bg-[#671F32] hover:text-white transition-colors w-fit"
            >
              <span>View All Products</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {arrivalsLoading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <ProductSkeleton key={i} />
              ))}
            </div>
          ) : (
            <div className="flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-7 sm:overflow-visible sm:pb-0">
              {newArrivals.slice(0, 8).map((product, idx) => (
                <div key={product._id} className="min-w-[74vw] snap-start sm:min-w-0">
                  <ProductCard product={product} index={idx} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 7: SIGNATURE COLLECTION CAMPAIGN */}
      <section ref={campaignRef} className="relative h-[78vh] min-h-[540px] overflow-hidden bg-[#24201E]">
        <img
          src="/images/signature-campaign.jpg"
          alt="Signature Collection Campaign"
          loading="lazy"
          className="campaign-parallax-img absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#24201E]/85 via-[#24201E]/45 to-transparent" />

        <div className="relative z-10 mx-auto flex h-full max-w-7xl items-center px-4 sm:px-6 lg:px-8">
          <RevealOnScroll className="max-w-xl text-white space-y-5">
            <span className="inline-block text-xs uppercase tracking-[0.28em] text-[#C5A46D]">
              Signature Atelier Campaign
            </span>
            <h2 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.08]">
              Designed to Make Every Moment Special.
            </h2>
            <p className="text-base text-[#FAF8F3]/85 leading-relaxed">
              Luminous tissue organzas and heirloom Kanjeevarams woven with subtle antique gold zari.
            </p>
            <div className="pt-2">
              <Link to="/collections">
                <MagneticButton className="inline-flex items-center gap-3 rounded-full bg-[#C5A46D] px-8 py-4 text-xs uppercase tracking-[0.2em] font-semibold text-[#24201E] hover:bg-white transition-colors">
                  <span>Explore Signature Edits</span>
                  <ArrowRight className="h-4 w-4" />
                </MagneticButton>
              </Link>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* SECTION 8: BEST SELLERS (Strictly Real Order Data) */}
      <section className="py-20 sm:py-24 bg-[#FAF8F3]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
                {realBestSellers.length > 0 ? 'Most Loved by Patrons' : 'Curator Selections'}
              </span>
              <h2 className="mt-2 font-serif-editorial text-4xl sm:text-5xl text-[#24201E]">
                {realBestSellers.length > 0 ? 'Best Sellers' : 'Signature Highlights'}
              </h2>
            </div>
            <Link
              to="/shop?sort=popularity"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#671F32] font-semibold"
            >
              <span>Shop All Favorites</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
            {(realBestSellers.length > 0 ? realBestSellers : featuredProducts).map((product, idx) => (
              <ProductCard
                key={product._id}
                product={product}
                index={idx}
                isBestSeller={realBestSellers.length > 0}
              />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 9: FASHION EDITORIAL / LOOKBOOK */}
      <section className="py-20 sm:py-28 bg-[#F1ECE3]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <RevealOnScroll className="lg:col-span-4 space-y-5">
              <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
                Editorial Lookbook 2026
              </span>
              <h2 className="font-serif-editorial text-4xl sm:text-5xl leading-[1.1] text-[#24201E]">
                {collections[2]?.name || 'Utsav Heritage'}
              </h2>
              <p className="text-sm sm:text-base text-[#24201E]/75 leading-relaxed">
                {collections[2]?.description ||
                  'Jewel-toned Banarasi silks and tailored ensembles designed for unforgettable gatherings.'}
              </p>
              <div className="pt-2">
                <Link
                  to="/collections"
                  className="inline-flex items-center gap-2.5 rounded-full bg-[#3F1525] px-7 py-3.5 text-xs uppercase tracking-[0.2em] text-[#C5A46D] hover:bg-[#671F32] hover:text-white transition-colors"
                >
                  <span>Explore Lookbook</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </RevealOnScroll>

            <div className="lg:col-span-8 relative grid grid-cols-12 gap-4 items-center">
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.8 }}
                className="col-span-8 sm:col-span-7 overflow-hidden rounded-3xl shadow-2xl"
              >
                <img
                  src="/images/lookbook-central.jpg"
                  alt="LAXMI Editorial Lookbook"
                  loading="lazy"
                  className="aspect-[3/4] w-full object-cover"
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 24, y: 24 }}
                whileInView={{ opacity: 1, x: 0, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.85, delay: 0.15 }}
                className="col-span-4 sm:col-span-5 -ml-10 sm:-ml-14 z-10 space-y-4"
              >
                <div className="overflow-hidden rounded-2xl border-4 border-[#FAF8F3] shadow-xl bg-white">
                  <img
                    src="/images/cat-designer-sarees.jpg"
                    alt="Organza Drape"
                    loading="lazy"
                    className="aspect-[3/4] w-full object-cover"
                  />
                </div>
                <div className="hidden sm:block rounded-2xl bg-white/90 p-4 backdrop-blur-xs shadow-lg border border-[#C5A46D]/30">
                  <p className="font-serif-editorial text-lg text-[#671F32]">
                    Handcrafted Zari Weaves
                  </p>
                  <p className="text-xs text-[#24201E]/65 mt-1">
                    Curated for weddings, sangeet &amp; intimate soirées.
                  </p>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 10: PROMOTIONAL BANNER */}
      <section className="py-16 sm:py-20 bg-[#FAF8F3]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[2rem] bg-[#3F1525] shadow-2xl">
            <img
              src="/images/promo-banner.jpg"
              alt="Celebrate Every Occasion in LAXMI"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#3F1525]/95 via-[#671F32]/75 to-transparent" />

            <div className="relative z-10 px-8 py-16 sm:px-14 sm:py-24 max-w-2xl">
              <span className="text-xs uppercase tracking-[0.28em] text-[#C5A46D]">
                Festive &amp; Bridal Atelier
              </span>
              <h2 className="mt-3 font-serif-editorial text-4xl sm:text-5xl text-white leading-tight">
                Celebrate Every Occasion in LAXMI.
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#FAF8F3]/85 leading-relaxed">
                From bridal trousseau Kanjeevarams to luminous festive anarkalis, discover pieces
                tailored to make your celebrations unforgettable.
              </p>
              <Link
                to="/shop?category=wedding-collection"
                className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#C5A46D] px-8 py-3.5 text-xs uppercase tracking-[0.2em] font-semibold text-[#24201E] hover:bg-white transition-colors"
              >
                <span>Explore Now</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 11: WHY CHOOSE LAXMI? */}
      <section className="py-20 bg-[#FAF8F3] border-y border-[#E8E4DE]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
              The Atelier Promise
            </span>
            <h2 className="mt-2 font-serif-editorial text-4xl sm:text-5xl text-[#24201E]">
              Why Choose LAXMI?
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                icon: Sparkles,
                title: 'Carefully Curated Collections',
                desc: 'Every saree and ensemble is hand-selected for weave purity, colour harmony, and drape.',
              },
              {
                icon: Award,
                title: 'Quality You Can Feel',
                desc: 'Authentic mulberry silk, tested zari, and breathable handloom cottons crafted to endure.',
              },
              {
                icon: Gem,
                title: 'Styles for Every Occasion',
                desc: 'Effortless daytime cottons to heirloom bridal Kanjeevarams under one roof.',
              },
              {
                icon: HeartHandshake,
                title: 'Personal Shopping Assistance',
                desc: 'Dedicated stylists on WhatsApp and in-boutique to help you choose with confidence.',
              },
            ].map((item, idx) => (
              <RevealOnScroll
                key={item.title}
                delay={idx * 0.08}
                className="rounded-3xl bg-[#F1ECE3]/65 p-7 border border-[#E8E4DE] hover:border-[#C5A46D] transition-colors"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#671F32] text-[#C5A46D]">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-serif-editorial text-2xl text-[#24201E]">{item.title}</h3>
                <p className="mt-2.5 text-sm text-[#24201E]/70 leading-relaxed">{item.desc}</p>
              </RevealOnScroll>
            ))}
          </div>

          {/* Animated Heritage Counters */}
          <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-6 rounded-3xl bg-[#3F1525] px-8 py-10 text-center text-[#FAF8F3]">
            <div>
              <div className="font-serif-editorial text-3xl sm:text-4xl text-[#C5A46D]">
                <AnimatedCounter target={100} suffix="%" />
              </div>
              <div className="mt-1 text-xs uppercase tracking-[0.2em] text-[#FAF8F3]/75">
                Silk Mark Certified
              </div>
            </div>
            <div>
              <div className="font-serif-editorial text-3xl sm:text-4xl text-[#C5A46D]">
                <AnimatedCounter target={45} suffix="+" />
              </div>
              <div className="mt-1 text-xs uppercase tracking-[0.2em] text-[#FAF8F3]/75">
                Master Weaver Looms
              </div>
            </div>
            <div>
              <div className="font-serif-editorial text-3xl sm:text-4xl text-[#C5A46D]">
                <AnimatedCounter target={8} />
              </div>
              <div className="mt-1 text-xs uppercase tracking-[0.2em] text-[#FAF8F3]/75">
                Signature Categories
              </div>
            </div>
            <div>
              <div className="font-serif-editorial text-3xl sm:text-4xl text-[#C5A46D]">
                <AnimatedCounter target={7} suffix=" Days" />
              </div>
              <div className="mt-1 text-xs uppercase tracking-[0.2em] text-[#FAF8F3]/75">
                Pan-India Express Dispatch
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 12: CUSTOMER REVIEWS (Strictly Real Approved Reviews) */}
      <section className="py-20 bg-[#F1ECE3]/55">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
            Patron Reflections
          </span>
          <h2 className="mt-2 font-serif-editorial text-4xl sm:text-5xl text-[#24201E]">
            Words from Our Patrons
          </h2>

          {reviews.length === 0 ? (
            <div className="mt-10 rounded-3xl border border-[#E8E4DE] bg-white p-10 shadow-xs">
              <p className="font-serif-editorial text-2xl text-[#24201E]">
                Be the First to Share Your LAXMI Experience
              </p>
              <p className="mt-2 text-sm text-[#24201E]/70 max-w-lg mx-auto">
                We only display verified, authentic reviews from our customers. After receiving your
                order, visit any product page to share your thoughts.
              </p>
              <Link
                to="/shop"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#671F32] px-7 py-3 text-xs uppercase tracking-[0.18em] text-white hover:bg-[#3F1525] transition-colors"
              >
                Explore the Collection
              </Link>
            </div>
          ) : (
            <div className="mt-10 rounded-3xl border border-[#E8E4DE] bg-white p-8 sm:p-12 shadow-sm">
              <div className="flex justify-center gap-1 mb-4">
                {[...Array(reviews[reviewIdx].rating)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-[#C5A46D] text-[#C5A46D]" />
                ))}
              </div>
              <p className="font-serif-editorial text-2xl sm:text-3xl text-[#24201E] italic leading-relaxed">
                &ldquo;{reviews[reviewIdx].comment}&rdquo;
              </p>
              <div className="mt-6 flex flex-col items-center gap-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#24201E]">
                  <span>{reviews[reviewIdx].customerName}</span>
                  {reviews[reviewIdx].isVerifiedPurchase && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F1ECE3] px-2.5 py-0.5 text-[10px] uppercase tracking-[0.14em] text-[#671F32]">
                      <CheckCircle2 className="h-3 w-3" /> Verified Purchase
                    </span>
                  )}
                </div>
                {typeof reviews[reviewIdx].product === 'object' && (
                  <Link
                    to={`/product/${reviews[reviewIdx].product.slug}`}
                    className="text-xs text-[#671F32] underline-offset-4 hover:underline"
                  >
                    {reviews[reviewIdx].product.name}
                  </Link>
                )}
              </div>

              {reviews.length > 1 && (
                <div className="mt-8 flex justify-center gap-3">
                  <button
                    onClick={() => setReviewIdx((i) => (i - 1 + reviews.length) % reviews.length)}
                    aria-label="Previous review"
                    className="rounded-full border border-[#E8E4DE] p-2 hover:border-[#671F32]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setReviewIdx((i) => (i + 1) % reviews.length)}
                    aria-label="Next review"
                    className="rounded-full border border-[#E8E4DE] p-2 hover:border-[#671F32]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 13: INSTAGRAM GALLERY */}
      <section className="py-20 bg-[#FAF8F3]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
                @laxmisilks
              </span>
              <h2 className="mt-2 font-serif-editorial text-4xl sm:text-5xl text-[#24201E]">
                Discover LAXMI Moments.
              </h2>
            </div>
            <a
              href={settingsData?.settings?.instagramUrl || 'https://instagram.com/laxmisilks'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[#671F32]/30 px-6 py-2.5 text-xs uppercase tracking-[0.18em] text-[#671F32] hover:bg-[#671F32] hover:text-white transition-colors w-fit"
            >
              <Instagram className="h-4 w-4" />
              <span>Follow on Instagram</span>
            </a>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              '/images/cat-wedding.jpg',
              '/images/cat-designer-sarees.jpg',
              '/images/editorial-diya.jpg',
              '/images/cat-festive.jpg',
              '/images/cat-readymade.jpg',
            ].map((src, idx) => (
              <a
                key={src}
                href={settingsData?.settings?.instagramUrl || 'https://instagram.com/laxmisilks'}
                target="_blank"
                rel="noopener noreferrer"
                className={`group relative overflow-hidden rounded-2xl bg-[#F1ECE3] ${
                  idx === 2 ? 'col-span-2 md:col-span-1 aspect-[3/4]' : 'aspect-[3/4]'
                }`}
              >
                <img
                  src={src}
                  alt="LAXMI Instagram Moment"
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-[#3F1525]/0 group-hover:bg-[#3F1525]/40 transition-colors flex items-center justify-center">
                  <Instagram className="h-7 w-7 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 14: NEWSLETTER */}
      <section className="py-20 bg-[#F1ECE3]">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 text-center">
          <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
            Private Invitations
          </span>
          <h2 className="mt-2 font-serif-editorial text-4xl sm:text-5xl text-[#24201E]">
            A Little Elegance in Your Inbox.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#24201E]/70">
            Receive early access to limited-edition Kanjeevaram weaves, festive lookbooks, and
            private boutique previews.
          </p>

          <form
            onSubmit={handleNewsletterSubmit}
            className="mt-8 flex flex-col sm:flex-row items-center gap-3 max-w-lg mx-auto"
          >
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              className="w-full flex-1 rounded-full border border-[#C5A46D]/50 bg-white px-6 py-3.5 text-sm text-[#24201E] placeholder:text-[#24201E]/40 focus:border-[#671F32] focus:outline-none"
            />
            <button
              type="submit"
              disabled={newsletterStatus.type === 'loading'}
              className="w-full sm:w-auto rounded-full bg-[#671F32] px-8 py-3.5 text-xs uppercase tracking-[0.2em] font-medium text-white hover:bg-[#3F1525] disabled:opacity-60 transition-colors"
            >
              {newsletterStatus.type === 'loading' ? 'Joining...' : 'Subscribe'}
            </button>
          </form>

          {newsletterStatus.message && (
            <p
              className={`mt-4 text-sm ${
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
