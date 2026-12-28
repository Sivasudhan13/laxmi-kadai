import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Upload, Plus, Trash2, Check, Image as ImageIcon, Layout, Menu } from 'lucide-react';
import { adminFetch } from '../lib/api';
import { uploadCompressedImage } from '../lib/imageUpload';

interface HeroSlide {
  image: string;
  isGraphicBanner: boolean;
  tag: string;
  title: string;
  subtitle: string;
  cta: string;
  to: string;
}

interface NavItemConfig {
  label: string;
  categorySlug?: string;
  url: string;
  showSizeDropdown?: boolean;
}

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
}

const PRODUCT_SHAPES = [
  { id: 'rounded', label: 'Classic Rounded', previewClass: 'rounded-lg' },
  { id: 'sharp', label: 'Editorial Sharp', previewClass: 'rounded-none' },
  { id: 'soft', label: 'Soft Boutique', previewClass: 'rounded-2xl' },
  { id: 'arch', label: 'Luxury Arch', previewClass: 'rounded-t-[40px] rounded-b-lg' },
  { id: 'pill', label: 'Capsule Pill', previewClass: 'rounded-[28px]' },
] as const;

const CATEGORY_SHAPES = [
  { id: 'circle', label: 'Story Circle', previewClass: 'rounded-full' },
  { id: 'boutique_arch', label: 'Boutique Arch + Pill', previewClass: 'rounded-t-full rounded-b-lg', hasPill: true },
  { id: 'rounded', label: 'Soft Rounded', previewClass: 'rounded-2xl' },
  { id: 'square', label: 'Clean Square', previewClass: 'rounded-none' },
  { id: 'arch', label: 'Temple Arch', previewClass: 'rounded-t-full rounded-b-lg' },
  { id: 'pill', label: 'Oval Pill', previewClass: 'rounded-[24px]' },
] as const;

export function StorefrontUiView() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['public-settings'],
    queryFn: () => adminFetch<{ settings: Record<string, unknown> }>('/api/settings'),
  });

  const { data: catData } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => adminFetch<{ categories: CategoryItem[] }>('/api/admin/categories'),
  });

  const [draft, setDraft] = useState<Record<string, unknown> | null>(null);
  const current = draft || data?.settings || {};

  const heroSlides: HeroSlide[] = Array.isArray(current.heroSlides)
    ? (current.heroSlides as HeroSlide[])
    : [];
  const navItems: NavItemConfig[] = Array.isArray(current.navItems)
    ? (current.navItems as NavItemConfig[])
    : [];

  const productCardShape = String(current.productCardShape || 'rounded');
  const categoryShape = String(current.categoryShape || 'circle');

  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [selectedCatId, setSelectedCatId] = useState('');
  const [catShowSizes, setCatShowSizes] = useState(true);
  const [customNav, setCustomNav] = useState({ label: '', url: '' });
  const [savedSection, setSavedSection] = useState('');

  const saveMut = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      adminFetch<{ settings: Record<string, unknown> }>('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    onSuccess: (res, vars) => {
      if (res?.settings) {
        qc.setQueryData(['public-settings'], { settings: res.settings });
      }
      setDraft(null);
      qc.invalidateQueries({ queryKey: ['public-settings'] });
      if (vars._section) {
        setSavedSection(String(vars._section));
        setTimeout(() => setSavedSection(''), 3000);
      }
    },
  });

  const updateDraft = (patch: Record<string, unknown>) => {
    setDraft((prev) => ({ ...(prev || data?.settings || {}), ...patch }));
  };

  const apiBase = import.meta.env.VITE_API_URL || '';
  const resolveMediaUrl = (url: string) => {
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

  const handleSlideUpload = async (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingIdx(idx);
    setUploadStatus('Compressing...');
    setUploadError('');
    try {
      const uploadedUrl = await uploadCompressedImage(file, (info) =>
        setUploadStatus(info.statusText)
      );
      const resolvedUrl = resolveMediaUrl(uploadedUrl);
      const next = [...heroSlides];
      next[idx] = { ...next[idx], image: resolvedUrl };
      updateDraft({ heroSlides: next });
      saveMut.mutate({ ...current, heroSlides: next, _section: 'hero' });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploadingIdx(null);
      setUploadStatus('');
      e.target.value = '';
    }
  };

  const moveItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return arr;
    const copy = [...arr];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    return copy;
  };

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h2 className="font-serif-editorial text-3xl text-[#24201E]">
          Storefront UI &amp; Design Customizer
        </h2>
        <p className="text-xs text-[#24201E]/65">
          Manage your Hero Carousel images, customize Product &amp; Category card shapes, and edit Website Navbar links.
        </p>
      </div>

      {/* SECTION 1: HERO CAROUSEL IMAGES */}
      <section className="rounded-2xl border border-[#E8E4DE] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E4DE] pb-3">
          <div className="flex items-center gap-2.5">
            <ImageIcon className="h-5 w-5 text-[#671F32]" />
            <div>
              <h3 className="font-serif-editorial text-2xl text-[#671F32]">
                1. Hero Carousel / Slider Images
              </h3>
              <p className="text-xs text-[#24201E]/60">
                Upload or update your homepage banner slider images, titles, and target links.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                updateDraft({
                  heroSlides: [
                    ...heroSlides,
                    {
                      image: '/images/banner-festive-ethnic.jpg',
                      isGraphicBanner: true,
                      tag: 'New Collection',
                      title: 'Timeless Silk Elegance',
                      subtitle: 'Explore our latest curated ethnic wear.',
                      cta: 'Shop Now',
                      to: '/shop',
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded-full border border-[#671F32] px-4 py-1.5 text-xs text-[#671F32] hover:bg-[#671F32] hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Add Slide
            </button>
            <button
              type="button"
              onClick={() => saveMut.mutate({ ...current, _section: 'hero' })}
              className="rounded-full bg-[#671F32] px-5 py-2 text-xs uppercase tracking-[0.14em] text-white"
            >
              {saveMut.isPending ? 'Saving...' : 'Save Carousel'}
            </button>
          </div>
        </div>

        {savedSection === 'hero' && (
          <p className="text-xs text-emerald-700 font-medium">Hero carousel slides updated!</p>
        )}
        {(uploadError || saveMut.isError) && (
          <p className="text-xs text-red-700 font-medium">
            {uploadError || (saveMut.error instanceof Error ? saveMut.error.message : 'Failed to save settings')}
          </p>
        )}

        <div className="space-y-4">
          {heroSlides.map((slide, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-[#E8E4DE] bg-[#FAF8F3]/65 p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
            >
              <div className="md:col-span-3 space-y-2">
                <img
                  src={resolveMediaUrl(slide.image)}
                  alt={slide.title || `Slide ${idx + 1}`}
                  className={`aspect-[16/9] w-full rounded-xl border border-[#E8E4DE] ${
                    slide.isGraphicBanner ? 'object-contain bg-[#3F1525]' : 'object-cover bg-white'
                  }`}
                />
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateDraft({ heroSlides: moveItem(heroSlides, idx, -1) })}
                    className="rounded-lg border border-[#E8E4DE] bg-white px-2 py-1 text-xs"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => updateDraft({ heroSlides: moveItem(heroSlides, idx, 1) })}
                    className="rounded-lg border border-[#E8E4DE] bg-white px-2 py-1 text-xs"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft({ heroSlides: heroSlides.filter((_, i) => i !== idx) })
                    }
                    className="ml-auto rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="sm:col-span-2 flex gap-2">
                  <input
                    placeholder="Banner Image URL *"
                    value={slide.image}
                    onChange={(e) => {
                      const next = [...heroSlides];
                      next[idx] = { ...next[idx], image: e.target.value };
                      updateDraft({ heroSlides: next });
                    }}
                    className="flex-1 rounded-xl border border-[#E8E4DE] bg-white px-3 py-2"
                  />
                  <label className="cursor-pointer rounded-xl border border-[#E8E4DE] bg-white px-3 py-2 flex items-center gap-1 hover:bg-[#F1ECE3]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploadingIdx === idx ? uploadStatus || 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleSlideUpload(idx, e)}
                      className="hidden"
                    />
                  </label>
                </div>

                <input
                  placeholder="Headline Title"
                  value={slide.title}
                  onChange={(e) => {
                    const next = [...heroSlides];
                    next[idx] = { ...next[idx], title: e.target.value };
                    updateDraft({ heroSlides: next });
                  }}
                  className="rounded-xl border border-[#E8E4DE] bg-white px-3 py-2"
                />
                <input
                  placeholder="Tag (e.g. New Season)"
                  value={slide.tag}
                  onChange={(e) => {
                    const next = [...heroSlides];
                    next[idx] = { ...next[idx], tag: e.target.value };
                    updateDraft({ heroSlides: next });
                  }}
                  className="rounded-xl border border-[#E8E4DE] bg-white px-3 py-2"
                />
                <input
                  placeholder="Subtitle"
                  value={slide.subtitle}
                  onChange={(e) => {
                    const next = [...heroSlides];
                    next[idx] = { ...next[idx], subtitle: e.target.value };
                    updateDraft({ heroSlides: next });
                  }}
                  className="rounded-xl border border-[#E8E4DE] bg-white px-3 py-2"
                />
                <div className="flex gap-2">
                  <input
                    placeholder="Button Text"
                    value={slide.cta}
                    onChange={(e) => {
                      const next = [...heroSlides];
                      next[idx] = { ...next[idx], cta: e.target.value };
                      updateDraft({ heroSlides: next });
                    }}
                    className="w-1/2 rounded-xl border border-[#E8E4DE] bg-white px-3 py-2"
                  />
                  <input
                    placeholder="Link (e.g. /shop)"
                    value={slide.to}
                    onChange={(e) => {
                      const next = [...heroSlides];
                      next[idx] = { ...next[idx], to: e.target.value };
                      updateDraft({ heroSlides: next });
                    }}
                    className="w-1/2 rounded-xl border border-[#E8E4DE] bg-white px-3 py-2"
                  />
                </div>
                <label className="sm:col-span-2 flex items-center gap-2 text-xs text-[#24201E]/75">
                  <input
                    type="checkbox"
                    checked={Boolean(slide.isGraphicBanner)}
                    onChange={(e) => {
                      const next = [...heroSlides];
                      next[idx] = { ...next[idx], isGraphicBanner: e.target.checked };
                      updateDraft({ heroSlides: next });
                    }}
                    className="accent-[#671F32]"
                  />
                  Graphic Banner (image already contains text — hide overlay text)
                </label>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 2: PRODUCT & CATEGORY CARD SHAPES */}
      <section className="rounded-2xl border border-[#E8E4DE] bg-white p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E4DE] pb-3">
          <div className="flex items-center gap-2.5">
            <Layout className="h-5 w-5 text-[#671F32]" />
            <div>
              <h3 className="font-serif-editorial text-2xl text-[#671F32]">
                2. Product &amp; Category Card Shapes
              </h3>
              <p className="text-xs text-[#24201E]/60">
                Choose a visual shape preset for your product cards and category avatars, then click Apply.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => saveMut.mutate({ ...current, _section: 'shapes' })}
            className="rounded-full bg-[#671F32] px-5 py-2 text-xs uppercase tracking-[0.14em] text-white"
          >
            {saveMut.isPending ? 'Applying...' : 'Apply Shapes'}
          </button>
        </div>

        {savedSection === 'shapes' && (
          <p className="text-xs text-emerald-700 font-medium">
            Card &amp; Category shapes applied to your live website!
          </p>
        )}

        {/* Product Card Shape Options */}
        <div className="space-y-3">
          <label className="block text-xs uppercase tracking-[0.16em] text-[#24201E]/70 font-semibold">
            Product Card Shape
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {PRODUCT_SHAPES.map((shape) => {
              const active = productCardShape === shape.id;
              return (
                <button
                  key={shape.id}
                  type="button"
                  onClick={() => updateDraft({ productCardShape: shape.id })}
                  className={`flex flex-col items-center gap-2 rounded-2xl border p-3 transition-all ${
                    active
                      ? 'border-[#671F32] bg-[#FAF8F3] ring-2 ring-[#671F32]/20'
                      : 'border-[#E8E4DE] bg-white hover:border-[#C5A46D]'
                  }`}
                >
                  <div
                    className={`h-20 w-16 bg-gradient-to-br from-[#671F32]/20 to-[#C5A46D]/30 border border-[#671F32]/40 ${shape.previewClass}`}
                  />
                  <span className="text-xs font-medium flex items-center gap-1">
                    {active && <Check className="h-3 w-3 text-[#671F32]" />}
                    {shape.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Category Shape Options */}
        <div className="space-y-3 pt-2">
          <label className="block text-xs uppercase tracking-[0.16em] text-[#24201E]/70 font-semibold">
            Category Thumbnail Shape
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            {CATEGORY_SHAPES.map((shape) => {
              const active = categoryShape === shape.id;
              return (
                <button
                  key={shape.id}
                  type="button"
                  onClick={() => updateDraft({ categoryShape: shape.id })}
                  className={`flex flex-col items-center gap-2 rounded-2xl border p-3 transition-all ${
                    active
                      ? 'border-[#671F32] bg-[#FAF8F3] ring-2 ring-[#671F32]/20'
                      : 'border-[#E8E4DE] bg-white hover:border-[#C5A46D]'
                  }`}
                >
                  <div className="relative flex flex-col items-center">
                    <div
                      className={`h-16 w-14 bg-gradient-to-br from-[#C5A46D]/35 to-[#671F32]/25 border-2 border-[#671F32]/50 ${shape.previewClass}`}
                    />
                    {'hasPill' in shape && shape.hasPill && (
                      <span className="-mt-2.5 rounded-full bg-[#671F32] px-2.5 py-0.5 text-[8px] font-semibold text-white">
                        Label
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-medium flex items-center gap-1 text-center">
                    {active && <Check className="h-3 w-3 text-[#671F32] shrink-0" />}
                    {shape.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 3: NAVBAR MENU BUILDER */}
      <section className="rounded-2xl border border-[#E8E4DE] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E4DE] pb-3">
          <div className="flex items-center gap-2.5">
            <Menu className="h-5 w-5 text-[#671F32]" />
            <div>
              <h3 className="font-serif-editorial text-2xl text-[#671F32]">
                3. Website Navbar Menu Builder
              </h3>
              <p className="text-xs text-[#24201E]/60">
                Add, remove, or reorder categories on your website&rsquo;s navigation bar.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => saveMut.mutate({ ...current, _section: 'navbar' })}
            className="rounded-full bg-[#671F32] px-5 py-2 text-xs uppercase tracking-[0.14em] text-white"
          >
            {saveMut.isPending ? 'Saving...' : 'Save Navbar'}
          </button>
        </div>

        {savedSection === 'navbar' && (
          <p className="text-xs text-emerald-700 font-medium">Navbar menu updated!</p>
        )}

        <div className="space-y-2">
          {navItems.map((item, idx) => (
            <div
              key={`${item.label}-${idx}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E8E4DE] bg-[#FAF8F3] px-3.5 py-2.5 text-sm"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-xs text-[#24201E]/45 font-mono">#{idx + 1}</span>
                <div>
                  <div className="font-medium text-[#24201E]">{item.label}</div>
                  <div className="text-[11px] text-[#24201E]/55">{item.url}</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {item.categorySlug && (
                  <label className="flex items-center gap-1 text-[11px] text-[#24201E]/75 mr-2">
                    <input
                      type="checkbox"
                      checked={Boolean(item.showSizeDropdown)}
                      onChange={(e) => {
                        const copy = [...navItems];
                        copy[idx] = { ...copy[idx], showSizeDropdown: e.target.checked };
                        updateDraft({ navItems: copy });
                      }}
                      className="accent-[#671F32]"
                    />
                    S–XXL Sizes
                  </label>
                )}
                <button
                  type="button"
                  onClick={() => updateDraft({ navItems: moveItem(navItems, idx, -1) })}
                  className="rounded-lg border border-[#E8E4DE] bg-white px-2 py-1 text-xs"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => updateDraft({ navItems: moveItem(navItems, idx, 1) })}
                  className="rounded-lg border border-[#E8E4DE] bg-white px-2 py-1 text-xs"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateDraft({ navItems: navItems.filter((_, i) => i !== idx) })
                  }
                  className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs text-red-700"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E8E4DE]">
          <div className="space-y-2">
            <label className="block text-xs uppercase tracking-[0.14em] text-[#671F32] font-semibold">
              Add Category to Navbar
            </label>
            <div className="flex gap-2">
              <select
                value={selectedCatId || catData?.categories[0]?._id || ''}
                onChange={(e) => setSelectedCatId(e.target.value)}
                className="flex-1 rounded-xl border border-[#E8E4DE] bg-white px-3 py-2 text-xs"
              >
                {catData?.categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const cat = catData?.categories.find(
                    (c) => c._id === (selectedCatId || catData?.categories[0]?._id)
                  );
                  if (!cat) return;
                  updateDraft({
                    navItems: [
                      ...navItems,
                      {
                        label: cat.name,
                        categorySlug: cat.slug,
                        url: `/shop?category=${cat.slug}`,
                        showSizeDropdown: catShowSizes,
                      },
                    ],
                  });
                }}
                className="rounded-xl bg-[#671F32] px-4 py-2 text-xs text-white whitespace-nowrap"
              >
                + Add
              </button>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#24201E]/75">
              <input
                type="checkbox"
                checked={catShowSizes}
                onChange={(e) => setCatShowSizes(e.target.checked)}
                className="accent-[#671F32]"
              />
              Include S, M, L, XL, XXL Size Dropdown
            </label>
          </div>

          <div className="space-y-2">
            <label className="block text-xs uppercase tracking-[0.14em] text-[#671F32] font-semibold">
              Add Custom Link
            </label>
            <div className="flex gap-2">
              <input
                placeholder="Label"
                value={customNav.label}
                onChange={(e) => setCustomNav({ ...customNav, label: e.target.value })}
                className="w-1/3 rounded-xl border border-[#E8E4DE] px-3 py-2 text-xs"
              />
              <input
                placeholder="URL (e.g. /shop)"
                value={customNav.url}
                onChange={(e) => setCustomNav({ ...customNav, url: e.target.value })}
                className="flex-1 rounded-xl border border-[#E8E4DE] px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!customNav.label.trim() || !customNav.url.trim()) return;
                  updateDraft({
                    navItems: [
                      ...navItems,
                      {
                        label: customNav.label.trim(),
                        categorySlug: '',
                        url: customNav.url.trim(),
                        showSizeDropdown: false,
                      },
                    ],
                  });
                  setCustomNav({ label: '', url: '' });
                }}
                className="rounded-xl border border-[#671F32] px-3 py-2 text-xs text-[#671F32] hover:bg-[#671F32] hover:text-white"
              >
                + Add
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
