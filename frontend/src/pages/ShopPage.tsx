import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  SlidersHorizontal,
  Grid2X2,
  List,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatINR } from '../lib/format';
import type { Category, Product, StoreSettings } from '../types';
import { ProductCard } from '../components/ProductCard';
import { ProductSkeleton } from '../components/animations/MotionPrimitives';
import { SEO } from '../components/SEO';
import { Link } from 'react-router-dom';

interface FilterMeta {
  colors: Array<{ name: string; hex: string }>;
  sizes: string[];
  priceRange: { min: number; max: number };
}

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const collection = searchParams.get('collection') || '';
  const color = searchParams.get('color') || '';
  const size = searchParams.get('size') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const inStock = searchParams.get('inStock') || '';
  const isNewArrival = searchParams.get('isNewArrival') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = Number(searchParams.get('page') || '1');

  const queryString = useMemo(() => {
    const p = new URLSearchParams();
    if (search) p.set('search', search);
    if (category) p.set('category', category);
    if (collection) p.set('collection', collection);
    if (color) p.set('color', color);
    if (size) p.set('size', size);
    if (minPrice) p.set('minPrice', minPrice);
    if (maxPrice) p.set('maxPrice', maxPrice);
    if (inStock) p.set('inStock', inStock);
    if (isNewArrival) p.set('isNewArrival', isNewArrival);
    p.set('sort', sort);
    p.set('page', String(page));
    p.set('limit', '12');
    return p.toString();
  }, [search, category, collection, color, size, minPrice, maxPrice, inStock, isNewArrival, sort, page]);

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch<{ categories: Category[] }>('/api/categories'),
  });

  const { data: metaData } = useQuery({
    queryKey: ['product-filter-meta'],
    queryFn: () => apiFetch<FilterMeta>('/api/products/filters'),
  });

  const { data: settingsData } = useQuery({
    queryKey: ['store-settings'],
    queryFn: () => apiFetch<{ settings: StoreSettings }>('/api/settings'),
    staleTime: 1000 * 60 * 2,
  });
  const enableSizeS = Boolean(settingsData?.settings?.enableSizeS);
  const visibleFilterSizes = (metaData?.sizes || []).filter(
    (s) => enableSizeS || s.toUpperCase() !== 'S'
  );

  const { data: prodData, isLoading } = useQuery({
    queryKey: ['shop-products', queryString],
    queryFn: () =>
      apiFetch<{ products: Product[]; total: number; page: number; pages: number }>(
        `/api/products?${queryString}`
      ),
  });

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchParams({});
  };

  const products = prodData?.products || [];
  const total = prodData?.total || 0;
  const pages = prodData?.pages || 1;
  const categories = catData?.categories || [];

  const FilterPanel = (
    <div className="space-y-7">
      {/* Categories */}
      <div>
        <h3 className="text-xs uppercase tracking-[0.22em] text-[#671F32] font-semibold mb-3">
          Category
        </h3>
        <div className="space-y-2">
          <button
            onClick={() => updateParam('category', '')}
            className={`block w-full text-left text-sm py-1 transition-colors ${
              !category ? 'text-[#671F32] font-semibold' : 'text-[#24201E]/75 hover:text-[#671F32]'
            }`}
          >
            All Categories
          </button>
          {categories.map((c) => (
            <button
              key={c._id}
              onClick={() => updateParam('category', c.slug)}
              className={`block w-full text-left text-sm py-1 transition-colors ${
                category === c.slug
                  ? 'text-[#671F32] font-semibold'
                  : 'text-[#24201E]/75 hover:text-[#671F32]'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <h3 className="text-xs uppercase tracking-[0.22em] text-[#671F32] font-semibold mb-3">
          Price Range (₹)
        </h3>
        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="number"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => updateParam('minPrice', e.target.value)}
            className="w-full rounded-xl border border-[#E8E4DE] bg-white px-3 py-2 text-xs focus:border-[#671F32] focus:outline-none"
          />
          <input
            type="number"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => updateParam('maxPrice', e.target.value)}
            className="w-full rounded-xl border border-[#E8E4DE] bg-white px-3 py-2 text-xs focus:border-[#671F32] focus:outline-none"
          />
        </div>
      </div>

      {/* Colour */}
      {metaData?.colors && metaData.colors.length > 0 && (
        <div>
          <h3 className="text-xs uppercase tracking-[0.22em] text-[#671F32] font-semibold mb-3">
            Colour
          </h3>
          <div className="flex flex-wrap gap-2">
            {metaData.colors.map((c) => {
              const active = color.toLowerCase() === c.name.toLowerCase();
              return (
                <button
                  key={c.name}
                  onClick={() => updateParam('color', active ? '' : c.name)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors ${
                    active
                      ? 'border-[#671F32] bg-[#671F32] text-white'
                      : 'border-[#E8E4DE] bg-white text-[#24201E] hover:border-[#671F32]'
                  }`}
                >
                  <span
                    style={{ backgroundColor: c.hex }}
                    className="h-3 w-3 rounded-full border border-black/15"
                  />
                  <span>{c.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Size */}
      {visibleFilterSizes.length > 0 && (
        <div>
          <h3 className="text-xs uppercase tracking-[0.22em] text-[#671F32] font-semibold mb-3">
            Size
          </h3>
          <div className="flex flex-wrap gap-2">
            {visibleFilterSizes.map((s) => {
              const active = size === s;
              return (
                <button
                  key={s}
                  onClick={() => updateParam('size', active ? '' : s)}
                  className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                    active
                      ? 'border-[#671F32] bg-[#671F32] text-white'
                      : 'border-[#E8E4DE] bg-white text-[#24201E] hover:border-[#671F32]'
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Availability & New Arrivals */}
      <div className="space-y-2.5 pt-2 border-t border-[#E8E4DE]">
        <label className="flex items-center gap-2.5 text-sm text-[#24201E] cursor-pointer">
          <input
            type="checkbox"
            checked={inStock === 'true'}
            onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : '')}
            className="accent-[#671F32] h-4 w-4"
          />
          <span>In Stock Only</span>
        </label>
        <label className="flex items-center gap-2.5 text-sm text-[#24201E] cursor-pointer">
          <input
            type="checkbox"
            checked={isNewArrival === 'true'}
            onChange={(e) => updateParam('isNewArrival', e.target.checked ? 'true' : '')}
            className="accent-[#671F32] h-4 w-4"
          />
          <span>New Arrivals Only</span>
        </label>
      </div>

      <button
        onClick={clearAllFilters}
        className="w-full rounded-full border border-[#671F32]/30 py-2.5 text-xs uppercase tracking-[0.18em] text-[#671F32] hover:bg-[#671F32] hover:text-white transition-colors"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF8F3] py-12 sm:py-16">
      <SEO
        title="Shop Luxury Ethnic Wear"
        description="Browse Kanjeevaram silk sarees, Banarasi weaves, designer organzas, kurtis, and bridal collections."
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="border-b border-[#E8E4DE] pb-8 mb-8">
          <span className="text-xs uppercase tracking-[0.26em] text-[#671F32] font-semibold">
            LAXMI Boutique Catalog
          </span>
          <h1 className="mt-2 font-serif-editorial text-4xl sm:text-5xl text-[#24201E]">
            {category
              ? categories.find((c) => c.slug === category)?.name || 'Curated Selection'
              : isNewArrival === 'true'
              ? 'New Arrivals'
              : 'All Creations'}
          </h1>

          {/* Search & Toolbar */}
          <div className="mt-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#24201E]/45" />
              <input
                type="text"
                value={search}
                onChange={(e) => updateParam('search', e.target.value)}
                placeholder="Search sarees, fabrics, colours..."
                className="w-full rounded-full border border-[#E8E4DE] bg-white pl-11 pr-4 py-2.5 text-sm focus:border-[#671F32] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden inline-flex items-center gap-2 rounded-full border border-[#E8E4DE] bg-white px-4 py-2 text-xs uppercase tracking-[0.16em]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Filters</span>
              </button>

              <span className="text-xs text-[#24201E]/65">
                {total} {total === 1 ? 'creation' : 'creations'}
              </span>

              <select
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="rounded-full border border-[#E8E4DE] bg-white px-4 py-2 text-xs text-[#24201E] focus:border-[#671F32] focus:outline-none"
              >
                <option value="newest">Sort: Newest</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="popularity">Popularity</option>
                <option value="discount">Highest Discount</option>
              </select>

              <div className="hidden sm:flex items-center rounded-full border border-[#E8E4DE] bg-white p-1">
                <button
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  className={`rounded-full p-1.5 ${
                    viewMode === 'grid' ? 'bg-[#671F32] text-white' : 'text-[#24201E]/60'
                  }`}
                >
                  <Grid2X2 className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  className={`rounded-full p-1.5 ${
                    viewMode === 'list' ? 'bg-[#671F32] text-white' : 'text-[#24201E]/60'
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-3">{FilterPanel}</aside>

          {/* Product Grid / List */}
          <div className="lg:col-span-9">
            {isLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <ProductSkeleton key={i} />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-3xl border border-[#E8E4DE] bg-white p-12 text-center">
                <h2 className="font-serif-editorial text-3xl text-[#24201E]">
                  No Matching Creations Found
                </h2>
                <p className="mt-2 text-sm text-[#24201E]/65">
                  Try adjusting your filters or explore our full collection.
                </p>
                <button
                  onClick={clearAllFilters}
                  className="mt-6 rounded-full bg-[#671F32] px-7 py-3 text-xs uppercase tracking-[0.18em] text-white"
                >
                  View All Products
                </button>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-6 sm:gap-7">
                {products.map((product, idx) => (
                  <ProductCard key={product._id} product={product} index={idx} />
                ))}
              </div>
            ) : (
              <div className="space-y-5">
                {products.map((product) => (
                  <Link
                    key={product._id}
                    to={`/product/${product.slug}`}
                    className="flex flex-col sm:flex-row gap-6 rounded-3xl border border-[#E8E4DE] bg-white p-4 hover:border-[#C5A46D] transition-colors"
                  >
                    <img
                      src={product.images[0]?.url}
                      alt={product.name}
                      className="h-56 w-full sm:w-44 rounded-2xl object-cover shrink-0"
                    />
                    <div className="flex flex-col justify-center space-y-2">
                      <span className="text-[11px] uppercase tracking-[0.2em] text-[#671F32]">
                        {product.category?.name}
                      </span>
                      <h3 className="font-serif-editorial text-2xl text-[#24201E]">
                        {product.name}
                      </h3>
                      <p className="text-sm text-[#24201E]/70 line-clamp-2">{product.description}</p>
                      <div className="pt-2 flex items-baseline gap-3">
                        <span className="text-lg font-semibold text-[#24201E]">
                          {formatINR(product.price)}
                        </span>
                        {product.originalPrice > product.price && (
                          <span className="text-sm text-[#24201E]/45 line-through">
                            {formatINR(product.originalPrice)}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {/* Pagination */}
            {pages > 1 && (
              <div className="mt-12 flex items-center justify-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => updateParam('page', String(page - 1))}
                  className="rounded-full border border-[#E8E4DE] p-2.5 disabled:opacity-40 hover:border-[#671F32]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {[...Array(pages)].map((_, idx) => {
                  const p = idx + 1;
                  return (
                    <button
                      key={p}
                      onClick={() => updateParam('page', String(p))}
                      className={`h-9 w-9 rounded-full text-xs font-medium transition-colors ${
                        page === p
                          ? 'bg-[#671F32] text-white'
                          : 'border border-[#E8E4DE] bg-white text-[#24201E] hover:border-[#671F32]'
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
                <button
                  disabled={page >= pages}
                  onClick={() => updateParam('page', String(page + 1))}
                  className="rounded-full border border-[#E8E4DE] p-2.5 disabled:opacity-40 hover:border-[#671F32]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileFiltersOpen(false)}
            className="fixed inset-0 bg-black/50"
          />
          <div className="relative z-10 w-80 max-w-[85vw] bg-[#FAF8F3] h-full overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#E8E4DE]">
              <span className="font-serif-editorial text-2xl">Filters</span>
              <button onClick={() => setMobileFiltersOpen(false)} className="p-1">
                <X className="h-5 w-5" />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
